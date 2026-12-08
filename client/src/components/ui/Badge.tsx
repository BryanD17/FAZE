import type { HTMLAttributes } from 'react';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warn' | 'danger';

const TONES: Record<BadgeTone, string> = {
  neutral: 'border-subtle bg-surface-overlay text-content-muted',
  accent: 'border-accent/30 bg-accent-soft text-accent',
  success: 'border-success/30 bg-success/10 text-success',
  warn: 'border-warn/30 bg-warn/10 text-warn',
  danger: 'border-danger/30 bg-danger/10 text-danger',
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  /** Colour. Default `neutral`. Colour is never the only signal: the text is. */
  tone?: BadgeTone;
  /** Optional leading icon. */
  icon?: IconName;
  /** `sm` 20 px, `md` 24 px tall. Default `sm`. */
  size?: 'sm' | 'md';
};

/** Small non-interactive status label ("Open", "Full", "Owner"). */
export function Badge({
  tone = 'neutral',
  icon,
  size = 'sm',
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xs border font-medium',
        size === 'sm' ? 'h-5 px-1.5 text-xs' : 'h-6 px-2 text-sm',
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 12 : 14} /> : null}
      {children}
    </span>
  );
}
