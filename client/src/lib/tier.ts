/**
 * Match tiers (docs/overhaul/SPEC.md §4.2): a 0–100 match score maps to a
 * letter, S 90–100, A 70–89, B 50–69, C 25–49, D 0–24.
 *
 * The class strings below are written out in full so Tailwind's scanner sees
 * them (never build `bg-tier-${x}` at run time).
 */

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D';

/** All tiers, best first. */
export const TIERS: readonly Tier[] = ['S', 'A', 'B', 'C', 'D'];

/** Lowest score (inclusive) for each tier. */
export const TIER_MIN: Readonly<Record<Tier, number>> = { S: 90, A: 70, B: 50, C: 25, D: 0 };

/**
 * The tier for a match score. Scores are clamped to 0–100 and rounded first,
 * so 89.6 is S and a non-finite score is D.
 */
export function tierOf(score: number): Tier {
  const s = Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : 0;
  if (s >= TIER_MIN.S) return 'S';
  if (s >= TIER_MIN.A) return 'A';
  if (s >= TIER_MIN.B) return 'B';
  if (s >= TIER_MIN.C) return 'C';
  return 'D';
}

/** Short human label, e.g. "Excellent match". */
export const TIER_LABEL: Readonly<Record<Tier, string>> = {
  S: 'Excellent match',
  A: 'Great match',
  B: 'Good match',
  C: 'Fair match',
  D: 'Weak match',
};

/** Score range as text, e.g. "90–100". */
export function tierRange(tier: Tier): string {
  const i = TIERS.indexOf(tier);
  const upper = i === 0 ? 100 : TIER_MIN[TIERS[i - 1] ?? 'S'] - 1;
  return `${TIER_MIN[tier]}–${upper}`;
}

/** Tailwind classes for each tier. */
export type TierClasses = {
  /** Tier colour as text. */
  text: string;
  /** Solid tier fill (pair with `onFill` text). */
  fill: string;
  /** Text colour readable on `fill`. */
  onFill: string;
  /** 15% tint for rows and cards. Use content-muted, not faint, on it. */
  tint: string;
  /** Tier colour border (e.g. a row's left edge). */
  border: string;
  /** SVG stroke in the tier colour. */
  stroke: string;
};

export const TIER_CLASSES: Readonly<Record<Tier, TierClasses>> = {
  S: {
    text: 'text-tier-s',
    fill: 'bg-tier-s',
    onFill: 'text-surface-sunken',
    tint: 'bg-tier-s/15',
    border: 'border-tier-s',
    stroke: 'stroke-tier-s',
  },
  A: {
    text: 'text-tier-a',
    fill: 'bg-tier-a',
    onFill: 'text-surface-sunken',
    tint: 'bg-tier-a/15',
    border: 'border-tier-a',
    stroke: 'stroke-tier-a',
  },
  B: {
    text: 'text-tier-b',
    fill: 'bg-tier-b',
    onFill: 'text-surface-sunken',
    tint: 'bg-tier-b/15',
    border: 'border-tier-b',
    stroke: 'stroke-tier-b',
  },
  C: {
    text: 'text-tier-c',
    fill: 'bg-tier-c',
    onFill: 'text-surface-sunken',
    tint: 'bg-tier-c/15',
    border: 'border-tier-c',
    stroke: 'stroke-tier-c',
  },
  D: {
    text: 'text-tier-d',
    fill: 'bg-tier-d',
    onFill: 'text-surface-sunken',
    tint: 'bg-tier-d/15',
    border: 'border-tier-d',
    stroke: 'stroke-tier-d',
  },
};

/** Tailwind classes for a tier. */
export function tierClasses(tier: Tier): TierClasses {
  return TIER_CLASSES[tier];
}
