/**
 * Pulse Score formula. This is the only place it is defined: the daily job, the
 * admin approval route and the static export all call calculatePulse().
 *
 * Every input must be measured. If a number is not available, do not estimate it
 * here: leave the listing unscored. The public explanation lives in
 * app/methodology/pulse-score/page.tsx and must change with this file.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export interface PulseInputs {
  stars: number;
  watchers: number;
  openIssues: number;
  /** Default-branch commits in the last 30 days. */
  commits30d: number;
  /** ISO date of the latest default-branch commit, or null for an empty repository. */
  lastCommitAt: string | null;
  stars7d: number;
  forks7d: number;
  upvotes: number;
  downvotes: number;
  watchlistAdds: number;
}

export interface PulseScores {
  pulse_score: number;
  growth_score: number;
  activity_score: number;
  popularity_score: number;
  trust_score: number;
}

/** Stored when there is nothing to measure, such as a product without a public repository. */
export const UNSCORED: Record<keyof PulseScores, null> = {
  pulse_score: null,
  growth_score: null,
  activity_score: null,
  popularity_score: null,
  trust_score: null,
};

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

function recencyPoints(lastCommitAt: string | null, now: number): number {
  if (!lastCommitAt) return 0;
  const days = (now - new Date(lastCommitAt).getTime()) / DAY_MS;
  if (days < 7) return 3;
  if (days < 30) return 2.1;
  if (days < 90) return 0.9;
  return 0;
}

export function calculatePulse(input: PulseInputs, now = Date.now()): PulseScores {
  const growth = clamp(input.stars7d * 0.5 + input.forks7d * 0.3, 30);
  const activity = clamp(
    input.commits30d * 0.5 + recencyPoints(input.lastCommitAt, now) - (input.openIssues > 50 ? 1 : 0),
    25
  );
  const popularity = clamp(Math.log(input.stars + 1) * 1.75 + input.watchers * 0.015, 25);
  const trust = clamp(input.upvotes + input.watchlistAdds * 0.5 - input.downvotes * 1.5, 20);

  return {
    pulse_score: growth + activity + popularity + trust,
    growth_score: growth,
    activity_score: activity,
    popularity_score: popularity,
    trust_score: trust,
  };
}
