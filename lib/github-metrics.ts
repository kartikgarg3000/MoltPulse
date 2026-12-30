import type { PulseInputs } from './pulse-score';

const DEFAULT_ENDPOINT = 'https://api.github.com/graphql';
const DEFAULT_REST_URL = 'https://api.github.com';
const DAY_MS = 24 * 60 * 60 * 1000;
const REPO_NAME = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
const BATCH_SIZE = 20;
const HISTORY_CONCURRENCY = 8;
/** Most recent forks GitHub returns in one page. */
const RECENT_LIMIT = 100;

export type GithubMetrics = Omit<PulseInputs, 'upvotes' | 'downvotes' | 'watchlistAdds'> & {
  forks: number;
};

export interface GithubMetricsResult {
  metrics: Map<string, GithubMetrics>;
  /** Deleted, private or not a GitHub repository: there is nothing to score. */
  notFound: string[];
  /** Could not be read this time. Keep the previous score. */
  failed: string[];
  /** Why reads failed: "field: message" with the number of listings affected. */
  reasons: Map<string, number>;
}

interface RepoNode {
  stargazerCount: number;
  forkCount: number;
  watchers: { totalCount: number };
  issues: { totalCount: number };
  forks: { nodes: { createdAt: string }[] | null };
  defaultBranchRef: { target: { committedDate?: string; history?: { totalCount: number } } } | null;
}

interface GraphqlResponse {
  data?: Record<string, RepoNode | null> | null;
  errors?: { type?: string; message: string; path?: (string | number)[] }[];
}

/**
 * Events in the last 7 days, given the newest events first. When a full page of
 * results all falls inside the week, extrapolate from the rate it covers.
 */
export function weeklyCount(newestFirst: string[], now = Date.now()): number {
  const times = newestFirst.map((iso) => new Date(iso).getTime());
  const recent = times.filter((t) => now - t <= 7 * DAY_MS).length;
  if (recent < RECENT_LIMIT) return recent;
  const coveredDays = Math.max((now - times[times.length - 1]) / DAY_MS, 1 / 24);
  return Math.round((times.length / coveredDays) * 7);
}

export function buildMetricsQuery(repos: string[]): string {
  const fields = repos.map((repo, i) => {
    const [owner, name] = repo.split('/');
    return `r${i}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ...Metrics }`;
  });
  return `query($since: GitTimestamp!) {
  ${fields.join('\n  ')}
}
fragment Metrics on Repository {
  stargazerCount
  forkCount
  watchers { totalCount }
  issues(states: OPEN) { totalCount }
  forks(first: ${RECENT_LIMIT}, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { createdAt } }
  defaultBranchRef { target { ... on Commit { committedDate history(since: $since) { totalCount } } } }
}`;
}

/** Everything except stars7d, which needs the star history endpoint. */
function toMetrics(node: RepoNode, now: number): GithubMetrics {
  const head = node.defaultBranchRef?.target;
  return {
    stars: node.stargazerCount,
    forks: node.forkCount,
    watchers: node.watchers.totalCount,
    openIssues: node.issues.totalCount,
    commits30d: head?.history?.totalCount ?? 0,
    lastCommitAt: head?.committedDate ?? null,
    stars7d: 0,
    forks7d: weeklyCount((node.forks.nodes ?? []).map((n) => n.createdAt), now),
  };
}

async function requestBatch(repos: string[], token: string, now: number): Promise<GraphqlResponse> {
  const res = await fetch(process.env.GITHUB_GRAPHQL_URL || DEFAULT_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'MoltPulse',
    },
    body: JSON.stringify({
      query: buildMetricsQuery(repos),
      variables: { since: new Date(now - 30 * DAY_MS).toISOString() },
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (res.status === 401) throw new GithubAuthError('GitHub rejected GITHUB_TOKEN (401).');
  if (!res.ok) throw new Error(`GitHub GraphQL returned HTTP ${res.status}`);
  return (await res.json()) as GraphqlResponse;
}

interface StarWeek {
  /** Start of the week, in Unix seconds. */
  week: number;
  /** Stars per day, starting on Sunday. */
  days: number[];
}

/** Stars in the last seven daily buckets, today included. */
export function starsInLastWeek(weeks: StarWeek[], now = Date.now()): number {
  let total = 0;
  for (const { week, days } of weeks) {
    days.forEach((count, i) => {
      const start = week * 1000 + i * DAY_MS;
      if (start > now - 7 * DAY_MS && start <= now) total += count;
    });
  }
  return total;
}

/**
 * Since July 2026 only collaborators can list who starred a repository, so growth
 * comes from the aggregate star history endpoint, which exposes daily counts only.
 */
async function readStars7d(repo: string, token: string, now: number): Promise<number> {
  const base = process.env.GITHUB_API_URL || DEFAULT_REST_URL;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${base}/repos/${repo}/stargazers/history?per_page=2`, {
      headers: {
        Authorization: `bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'MoltPulse',
      },
      signal: AbortSignal.timeout(30_000),
    });
    if (res.ok) return starsInLastWeek((await res.json()) as StarWeek[], now);

    const waitMs = rateLimitWait(res);
    if (waitMs === null || attempt >= 3) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      throw new Error(`star history: HTTP ${res.status} ${body?.message ?? ''}`.trim());
    }
    if (attempt === 0) console.log(`  GitHub rate limit reached, waiting ${Math.ceil(waitMs / 60_000)} min...`);
    await new Promise((done) => setTimeout(done, waitMs));
  }
}

/** Milliseconds to wait, or null when the refusal is not a rate limit. */
function rateLimitWait(res: Response): number | null {
  if (res.status !== 403 && res.status !== 429) return null;
  const retryAfter = Number(res.headers.get('retry-after'));
  if (retryAfter > 0) return retryAfter * 1000;
  if (res.headers.get('x-ratelimit-remaining') !== '0') return null;
  const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
  return Math.max(reset - Date.now(), 0) + 1000;
}

/** A bad token fails every batch, so stop instead of retrying. */
export class GithubAuthError extends Error {}

/** Read real repository activity from GitHub, in batches. */
export async function fetchGithubMetrics(
  repos: string[],
  token: string,
  now = Date.now()
): Promise<GithubMetricsResult> {
  const result: GithubMetricsResult = { metrics: new Map(), notFound: [], failed: [], reasons: new Map() };

  const fail = (repo: string, reason: string) => {
    result.failed.push(repo);
    result.reasons.set(reason, (result.reasons.get(reason) ?? 0) + 1);
  };

  const readBatch = async (batch: string[]): Promise<void> => {
    let body: GraphqlResponse;
    try {
      body = await requestBatch(batch, token, now);
      if (!body.data) throw new Error(body.errors?.[0]?.message ?? 'Empty GitHub response');
    } catch (err) {
      if (err instanceof GithubAuthError) throw err;
      if (batch.length === 1) {
        fail(batch[0], (err as Error).message);
        return;
      }
      // One very large repository can time out a whole batch, so narrow it down.
      const middle = Math.ceil(batch.length / 2);
      await readBatch(batch.slice(0, middle));
      await readBatch(batch.slice(middle));
      return;
    }

    batch.forEach((repo, i) => {
      const alias = `r${i}`;
      const errors = body.errors?.filter((e) => e.path?.[0] === alias) ?? [];
      const node = body.data?.[alias];
      if (node && errors.length === 0) result.metrics.set(repo, toMetrics(node, now));
      else if (errors.some((e) => e.type === 'NOT_FOUND')) result.notFound.push(repo);
      else {
        const first = errors[0];
        const field = first?.path?.slice(1).filter((part) => typeof part === 'string').join('.');
        fail(repo, first ? `${field || 'repository'}: ${first.message}` : 'GitHub returned no data');
      }
    });
  };

  const readable: string[] = [];
  for (const repo of repos) {
    // Closed-source submissions are stored as "web/<host>", which is not a repository.
    if (REPO_NAME.test(repo) && !repo.startsWith('web/')) readable.push(repo);
    else result.notFound.push(repo);
  }

  for (let i = 0; i < readable.length; i += BATCH_SIZE) {
    await readBatch(readable.slice(i, i + BATCH_SIZE));
    if (result.metrics.size === 0 && result.failed.length >= BATCH_SIZE) {
      // Nothing has worked so far, so the cause is the token or the query, not one repository.
      const reasons = [...result.reasons.keys()].slice(0, 3).join(' | ');
      throw new Error(`GitHub refused every listing tried so far. Reason: ${reasons}`);
    }
    if (i > 0 && (i / BATCH_SIZE) % 25 === 0) console.log(`  Activity: ${i} of ${readable.length}`);
  }

  const starred = [...result.metrics].filter(([, m]) => m.stars > 0);
  let succeeded = 0;
  for (let i = 0; i < starred.length; i += HISTORY_CONCURRENCY) {
    await Promise.all(
      starred.slice(i, i + HISTORY_CONCURRENCY).map(async ([repo, metrics]) => {
        try {
          metrics.stars7d = await readStars7d(repo, token, now);
          succeeded++;
        } catch (err) {
          // Without growth the score would be wrong, so do not score this listing.
          result.metrics.delete(repo);
          fail(repo, (err as Error).message);
        }
      })
    );
    if (succeeded === 0) {
      const reasons = [...result.reasons.keys()].slice(-3).join(' | ');
      throw new Error(`GitHub refused the star history. Reason: ${reasons}`);
    }
    if (i > 0 && (i / HISTORY_CONCURRENCY) % 60 === 0) console.log(`  Star growth: ${i} of ${starred.length}`);
  }
  return result;
}
