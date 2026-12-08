import { SCORE_MAX, scoreParts } from '../../lib/score.ts';
import type { MatchCard } from '../../lib/types.ts';
import { cx } from './cx.ts';

/** The three score parts, their labels and colour classes (Game / Region / Free time). */
export const SCORE_PARTS = [
  { key: 'game', label: 'Game', bar: 'bg-score-game' },
  { key: 'region', label: 'Region', bar: 'bg-score-region' },
  { key: 'freeTime', label: 'Free time', bar: 'bg-score-time' },
] as const;

export type ScoreBreakdownProps = {
  /** The match; only `score`, `sameGame` and `sameRegion` are read. */
  match: Pick<MatchCard, 'score' | 'sameGame' | 'sameRegion'>;
  className?: string;
};

/**
 * One bar split into the three parts of the score. Each part also has a text
 * label with its points, so colour is never the only way to read it.
 */
export function ScoreBreakdown({ match, className }: ScoreBreakdownProps) {
  const parts = scoreParts(match);
  return (
    <div className={cx('mt-1 flex flex-col gap-1.5', className)}>
      <div
        aria-hidden
        className="flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-surface-overlay"
      >
        {SCORE_PARTS.map(({ key, bar }) =>
          parts[key] > 0 ? (
            <div key={key} className={bar} style={{ width: `${parts[key]}%` }} />
          ) : null,
        )}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-content-muted">
        {SCORE_PARTS.map(({ key, label, bar }) => (
          <li key={key} className="flex items-center gap-1.5">
            <span aria-hidden className={cx('inline-block h-2 w-2 rounded-full', bar)} />
            <span className="tabular-nums">
              {label} {parts[key]} / {SCORE_MAX[key]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
