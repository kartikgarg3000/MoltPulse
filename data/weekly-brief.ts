/**
 * Weekly Brief overrides (optional).
 *
 * By default, Signals + intro are generated automatically from the MoltPulse
 * directory (new listings, rising velocity, votes, categories, languages).
 *
 * Add notes here only when you want to pin an editor take on top of the auto feed.
 */

export type BriefNote = {
  title: string;
  body: string;
  href?: string;
  label?: string;
};

export type WeeklyBriefMeta = {
  /** Override auto week label, e.g. "Week of Nov 24, 2026" */
  weekLabel?: string;
  /** Override auto intro */
  intro?: string;
  /** Prepended before auto-generated signals */
  notes?: BriefNote[];
  /** If true, only show `notes` (skip auto signals) */
  replaceAutoNotes?: boolean;
};

/** Leave empty for full automation. */
export const CURRENT_BRIEF: WeeklyBriefMeta = {
  // notes: [{ title: '...', body: '...', href: '/submit', label: 'List yours' }],
  // replaceAutoNotes: false,
};
