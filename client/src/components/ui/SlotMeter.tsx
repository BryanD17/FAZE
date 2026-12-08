import { cx } from './cx.ts';

/** More slots than this draw as a bar instead of pips. */
const MAX_PIPS = 12;

export type SlotMeterProps = {
  /** Current members. */
  memberCount: number;
  /** Group size limit. */
  maxMembers: number;
  /** `sm` for dense rows, `md` for headers. Default `sm`. */
  size?: 'sm' | 'md';
  /** Hide the "3 / 5" text (the screen-reader text stays). */
  hideText?: boolean;
  className?: string;
};

/**
 * Group fill level: one pip per slot plus "3 / 5", or "Full" when no slot
 * is left. Screen readers hear "3 of 5 members" (and "full").
 */
export function SlotMeter({
  memberCount,
  maxMembers,
  size = 'sm',
  hideText = false,
  className,
}: SlotMeterProps) {
  const max = Math.max(0, Math.floor(maxMembers));
  const count = Math.max(0, Math.min(max, Math.floor(memberCount)));
  const full = max > 0 && count >= max;
  const pip = size === 'sm' ? 'h-2 w-1.5' : 'h-3 w-2';
  const filled = full ? 'bg-warn' : 'bg-accent';

  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <span className="sr-only">
        {memberCount} of {maxMembers} members{full ? ', full' : ''}
      </span>
      {max <= MAX_PIPS ? (
        <span aria-hidden className="flex items-center gap-0.5">
          {Array.from({ length: max }, (_, i) => (
            <span
              key={i}
              className={cx(
                'rounded-[2px]',
                pip,
                i < count ? filled : 'bg-surface-overlay ring-1 ring-inset ring-strong/60',
              )}
            />
          ))}
        </span>
      ) : (
        <span
          aria-hidden
          className="relative h-1.5 w-16 overflow-hidden rounded-full bg-surface-overlay"
        >
          <span
            className={cx('absolute inset-y-0 left-0', filled)}
            style={{ width: `${max === 0 ? 0 : (count / max) * 100}%` }}
          />
        </span>
      )}
      {!hideText ? (
        <span
          aria-hidden
          className={cx(
            'whitespace-nowrap tabular-nums',
            size === 'sm' ? 'text-xs' : 'text-sm',
            full ? 'font-semibold text-warn' : 'text-content-muted',
          )}
        >
          {full ? 'Full' : `${memberCount} / ${maxMembers}`}
        </span>
      ) : null}
    </span>
  );
}
