import { tierClasses, tierOf } from '../../lib/tier.ts';
import { cx } from './cx.ts';

export type ScoreRingSize = 'sm' | 'md' | 'lg';

const SIZES: Record<ScoreRingSize, { px: number; stroke: number; text: string }> = {
  sm: { px: 40, stroke: 3.5, text: 'text-sm' },
  md: { px: 56, stroke: 4.5, text: 'text-lg' },
  lg: { px: 88, stroke: 6, text: 'text-3xl' },
};

export type ScoreRingProps = {
  /** Match score 0–100 (clamped and rounded for display). */
  score: number;
  /** `sm` 40, `md` 56, `lg` 88 px. Default `md`. */
  size?: ScoreRingSize;
  /** Accessible name. Default "Match score 94 out of 100, tier S". */
  label?: string;
  className?: string;
};

/** Circular score gauge: tier-coloured arc with the number in the middle. */
export function ScoreRing({ score, size = 'md', label, className }: ScoreRingProps) {
  const value = Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : 0;
  const tier = tierOf(value);
  const { px, stroke, text } = SIZES[size];
  const r = (px - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const dash = (value / 100) * circumference;

  return (
    <span
      role="img"
      aria-label={label ?? `Match score ${value} out of 100, tier ${tier}`}
      className={cx('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: px, height: px }}
    >
      <svg aria-hidden width={px} height={px} viewBox={`0 0 ${px} ${px}`} className="-rotate-90">
        <circle
          cx={px / 2}
          cy={px / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-surface-overlay"
        />
        {value > 0 ? (
          <circle
            cx={px / 2}
            cy={px / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            className={tierClasses(tier).stroke}
          />
        ) : null}
      </svg>
      <span
        aria-hidden
        className={cx('absolute font-bold tabular-nums leading-none text-content-primary', text)}
      >
        {value}
      </span>
    </span>
  );
}
