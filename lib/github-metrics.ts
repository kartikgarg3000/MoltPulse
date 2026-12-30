import type { PulseInputs } from './pulse-score';

const DEFAULT_ENDPOINT = 'https://api.github.com/graphql';
const DAY_MS = 24 * 60 * 60 * 1000;
const REPO_NAME = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
const BATCH_SIZE = 20;
/** Most recent stars or forks GitHub returns in one page. */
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
}

interface RepoNode {
  stargazerCount: number;
  forkCount: number;
  watchers: { totalCount: number };
  issues: { totalCount: number };
  stargazers: { edges: { starredAt: string }[] | null };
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
  stargazers(first: ${RECENT_LIMIT}, orderBy: { field: STARRED_AT, direction: DESC }) { edges { starredAt } }
  forks(first: ${RECENT_LIMIT}, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { createdAt } }
  defaultBranchRef { target { ... on Commit { committedDate history(since: $since) { totalCount } } } }
}`;
}

function toMetrics(node: RepoNode, now: number): GithubMetrics {
  const head = node.defaultBranchRef?.target;
  return {
    stars: node.stargazerCount,
    forks: node.forkCount,
    watchers: node.watchers.totalCount,
    openIssues: node.issues.totalCount,
    commits30d: head?.history?.totalCount ?? 0,
    lastCommitAt: head?.committedDate ?? null,
    stars7d: weeklyCount((node.stargazers.edges ?? []).map((e) => e.starredAt), now),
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

/** A bad token fails every batch, so stop instead of retrying. */
export class GithubAuthError extends Error {}

/** Read real repository activity from GitHub, in batches. */
export async function fetchGithubMetrics(
  repos: string[],
  token: string,
  now = Date.now()
): Promise<GithubMetricsResult> {
  const result: GithubMetricsResult = { metrics: new Map(), notFound: [], failed: [] };

  const readBatch = async (batch: string[]): Promise<void> => {
    let body: GraphqlResponse;
    try {
      body = await requestBatch(batch, token, now);
      if (!body.data) throw new Error(body.errors?.[0]?.message ?? 'Empty GitHub response');
    } catch (err) {
      if (err instanceof GithubAuthError) throw err;
      if (batch.length === 1) {
        console.warn(`[GitHub] ${batch[0]}: ${(err as Error).message}`);
        result.failed.push(batch[0]);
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
      else result.failed.push(repo);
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
  }
  return result;
}
