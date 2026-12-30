/**
 * Recalculate every Pulse Score from GitHub activity, votes and watchlists.
 *
 *   npx tsx scripts/update-pulse.ts --dry-run   # print the new scores, write nothing
 *   npx tsx scripts/update-pulse.ts --dry-run --limit 40   # quick check
 *   npx tsx scripts/update-pulse.ts             # write them
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and GITHUB_TOKEN.
 */
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { resolve } from 'path';
import { fetchGithubMetrics } from '../lib/github-metrics';
import { calculatePulse, UNSCORED } from '../lib/pulse-score';

dotenv.config({ path: resolve(process.cwd(), '.env.local') });

const DRY_RUN = process.argv.includes('--dry-run');
const limitFlag = process.argv.indexOf('--limit');
const LIMIT = limitFlag > 0 ? Number(process.argv[limitFlag + 1]) : Infinity;
if (!(LIMIT > 0) || (LIMIT !== Infinity && !DRY_RUN)) {
    console.error('Use --limit with a positive number, together with --dry-run.');
    process.exit(1);
}
const PAGE_SIZE = 1000;
const WRITE_CONCURRENCY = 10;

function requireEnv(name: string, why: string): string {
    const value = process.env[name];
    if (!value) {
        console.error(`Missing ${name}: ${why}`);
        process.exit(1);
    }
    return value;
}

const supabaseUrl = requireEnv('NEXT_PUBLIC_SUPABASE_URL', 'the Supabase project to update.');
const serviceKey = requireEnv(
    'SUPABASE_SERVICE_ROLE_KEY',
    'row-level security hides watchlists from the public key, so Trust would be wrong without it.'
);
const githubToken = requireEnv('GITHUB_TOKEN', 'the GitHub GraphQL API does not allow anonymous reads.');

const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

/** Supabase returns at most 1,000 rows per request, so read page by page. */
async function readAll<T>(table: string, columns: string, orderBy: string): Promise<T[]> {
    const rows: T[] = [];
    for (;;) {
        const { data, error } = await supabase
            .from(table)
            .select(columns)
            .order(orderBy)
            .range(rows.length, rows.length + PAGE_SIZE - 1);
        if (error) throw new Error(`Could not read ${table}: ${error.message}`);
        rows.push(...(data as T[]));
        if (data.length < PAGE_SIZE) return rows;
    }
}

interface Community { upvotes: number; downvotes: number; watchlistAdds: number }

async function readCommunity(): Promise<(repo: string) => Community> {
    // Count the vote rows, which need a signed-in user, rather than the cached agents.votes.
    const [votes, watches] = await Promise.all([
        readAll<{ agent_repo: string; vote_type: string | null }>('agent_votes', 'agent_repo,vote_type', 'id'),
        readAll<{ agent_repo: string }>('watchlist', 'agent_repo', 'id'),
    ]);
    const byRepo = new Map<string, Community>();
    const entry = (repo: string) => {
        if (!byRepo.has(repo)) byRepo.set(repo, { upvotes: 0, downvotes: 0, watchlistAdds: 0 });
        return byRepo.get(repo)!;
    };
    for (const vote of votes) entry(vote.agent_repo)[vote.vote_type === 'down' ? 'downvotes' : 'upvotes']++;
    for (const watch of watches) entry(watch.agent_repo).watchlistAdds++;
    return (repo) => byRepo.get(repo) ?? { upvotes: 0, downvotes: 0, watchlistAdds: 0 };
}

type Update = { repo: string; old: number | null; values: Record<string, number | null> };

/** Write one row and confirm the database kept the value. Returns an error message or null. */
async function writeUpdate({ repo, values }: Update): Promise<string | null> {
    const { data, error } = await supabase
        .from('agents')
        .update(values)
        .eq('repo', repo)
        .select('pulse_score')
        .maybeSingle();
    if (error) return error.message;
    if (!data) return 'no row was updated';
    const same = values.pulse_score === null
        ? data.pulse_score === null
        : data.pulse_score !== null && Math.abs(data.pulse_score - values.pulse_score) < 0.01;
    return same
        ? null
        : 'the database stored a different score. Drop the trigger on_agent_update_pulse_score if it exists.';
}

function printSummary(updates: Update[]) {
    const scored = updates.filter((u) => u.values.pulse_score !== null);
    const bands = [0, 20, 40, 60, 80].map((low) => {
        const count = scored.filter((u) => Math.min(99, u.values.pulse_score!) >= low && Math.min(99, u.values.pulse_score!) < low + 20).length;
        return `${low}-${low + 20}: ${count}`;
    });
    console.log(`\nScored ${scored.length} | Unscored ${updates.length - scored.length}`);
    console.log(`Distribution  ${bands.join('  ')}`);
    console.log('\nTop 20 (old -> new)');
    [...scored]
        .sort((a, b) => b.values.pulse_score! - a.values.pulse_score!)
        .slice(0, 20)
        .forEach((u) => {
            const v = u.values;
            console.log(
                `  ${u.repo}: ${Math.round(u.old ?? 0)} -> ${Math.round(v.pulse_score!)}` +
                `  (G ${v.growth_score!.toFixed(1)}  A ${v.activity_score!.toFixed(1)}  P ${v.popularity_score!.toFixed(1)}  T ${v.trust_score!.toFixed(1)})`
            );
        });
}

async function main() {
    const all = await readAll<{ repo: string; pulse_score: number | null; is_visible: boolean | null }>(
        'agents', 'repo,pulse_score,is_visible', 'repo'
    );
    // Hidden listings are never ranked, so clear their score instead of spending GitHub quota on them.
    const hidden = all.filter((a) => a.is_visible === false);
    const agents = all.filter((a) => a.is_visible !== false).slice(0, LIMIT);
    console.log(`${all.length} listings, ${hidden.length} hidden. Reading GitHub activity for ${agents.length}...`);

    const [communityFor, github] = await Promise.all([
        readCommunity(),
        fetchGithubMetrics(agents.map((a) => a.repo), githubToken),
    ]);

    const updates: Update[] = [];
    const notFound = new Set(github.notFound);
    for (const { repo, pulse_score: old } of agents) {
        const metrics = github.metrics.get(repo);
        if (metrics) {
            updates.push({
                repo,
                old,
                values: {
                    ...calculatePulse({ ...metrics, ...communityFor(repo) }),
                    stars: metrics.stars,
                    forks: metrics.forks,
                    watchers: metrics.watchers,
                    open_issues: metrics.openIssues,
                    recent_commits: metrics.commits30d,
                    contributors_count: null, // earlier versions stored a random number here
                },
            });
        } else if (notFound.has(repo)) {
            updates.push({ repo, old, values: { ...UNSCORED } });
        }
    }

    printSummary(updates);
    if (github.failed.length > 0) {
        console.warn(`\n${github.failed.length} listings could not be read and keep their old score: ${github.failed.slice(0, 10).join(', ')}`);
        for (const [reason, count] of github.reasons) console.warn(`  ${count} x ${reason}`);
        // A few unreadable repositories are normal. Many mean GitHub or the token has a problem.
        if (github.failed.length > agents.length * 0.05) {
            throw new Error('Too many listings could not be read, so nothing was written.');
        }
    }

    if (DRY_RUN) {
        console.log('\nDry run: nothing was written.');
        return;
    }

    for (const { repo, pulse_score: old } of hidden) {
        if (old !== null) updates.push({ repo, old, values: { ...UNSCORED } });
    }

    let written = 0;
    for (let i = 0; i < updates.length; i += WRITE_CONCURRENCY) {
        const batch = updates.slice(i, i + WRITE_CONCURRENCY);
        const errors = await Promise.all(batch.map(writeUpdate));
        const firstError = errors.findIndex(Boolean);
        if (firstError >= 0) {
            throw new Error(`Stopped after ${written} updates. ${batch[firstError].repo}: ${errors[firstError]}`);
        }
        written += batch.length;
    }
    console.log(`\nUpdated ${written} listings.`);
}

main().catch((err) => {
    console.error('Pulse update failed:', err.message ?? err);
    process.exit(1);
});
