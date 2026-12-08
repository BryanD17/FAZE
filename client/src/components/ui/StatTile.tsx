import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

export type StatTone = 'default' | 'accent' | 'success' | 'warn' | 'danger';

const VALUE_TONE: Record<StatTone, string> = {
  default: 'text-content-primary',
  accent: 'text-accent',
  success: 'text-success',
  warn: 'text-warn',
  danger: 'text-danger',
};

export type StatTileProps = {
  /** Small label under the number ("Matches found"). */
  label: ReactNode;
  /** The big number (format it first, e.g. `n.toLocaleString()`). */
  value: ReactNode;
  /** Optional icon in the top-right corner. */
  icon?: IconName;
  /** Optional extra line under the label ("of 100"). */
  hint?: ReactNode;
  /** Colour of the number. Default `default`. */
  tone?: StatTone;
  /** Drop the card frame (for stat strips inside a hero or card). */
  bare?: boolean;
  className?: string;
};

/** Big number + small label stat block. Numbers use tabular figures. */
export function StatTile({
  label,
  value,
  icon,
  hint,
  tone = 'default',
  bare = false,
  className,
}: StatTileProps) {
  return (
    <div
      className={cx(
        'relative flex min-w-0 flex-col',
        !bare && 'rounded border border-subtle bg-surface-raised px-4 py-3.5',
        className,
      )}
    >
      {icon ? (
        <Icon
          name={icon}
          size={16}
          className={cx('absolute right-3.5 top-3.5 text-content-faint', bare && 'hidden')}
        />
      ) : null}
      <p
        className={cx(
          'truncate text-2xl font-bold tabular-nums leading-tight sm:text-3xl',
          VALUE_TONE[tone],
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 truncate text-sm text-content-muted">{label}</p>
      {hint ? <p className="mt-1 text-xs text-content-faint">{hint}</p> : null}
    </div>
  );
}
