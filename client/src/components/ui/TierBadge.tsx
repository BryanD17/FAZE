import { TIER_LABEL, tierClasses, tierOf, type Tier } from '../../lib/tier.ts';
import { cx } from './cx.ts';

export type TierBadgeSize = 'sm' | 'md' | 'lg';

const SIZES: Record<TierBadgeSize, string> = {
  sm: 'h-5 min-w-5 text-xs rounded-xs',
  md: 'h-7 min-w-7 text-sm rounded-sm',
  lg: 'h-10 min-w-10 text-xl rounded',
};

export type TierBadgeProps = ({ tier: Tier; score?: never } | { score: number; tier?: never }) & {
  /** `sm` 20, `md` 28, `lg` 40 px. Default `md`. */
  size?: TierBadgeSize;
  /** Show the tier label ("Excellent match") after the letter. */
  showLabel?: boolean;
  className?: string;
};

/**
 * Tier letter (S/A/B/C/D) on its tier colour. Pass a `tier` or a `score`.
 * The accessible name is "Tier S" so colour is never the only signal.
 */
export function TierBadge(props: TierBadgeProps) {
  const { size = 'md', showLabel = false, className } = props;
  const tier: Tier = props.tier ?? tierOf(props.score ?? 0);
  const c = tierClasses(tier);
  return (
    <span className={cx('inline-flex shrink-0 items-center gap-2', className)}>
      <span
        role="img"
        aria-label={`Tier ${tier}`}
        className={cx(
          'inline-flex items-center justify-center px-1 font-bold leading-none',
          c.fill,
          c.onFill,
          SIZES[size],
        )}
      >
        <span aria-hidden>{tier}</span>
      </span>
      {showLabel ? (
        <span className={cx('text-sm font-medium', c.text)}>{TIER_LABEL[tier]}</span>
      ) : null}
    </span>
  );
}
