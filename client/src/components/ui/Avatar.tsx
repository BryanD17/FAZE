import { avatarBackground, initialsOf } from '../../lib/color.ts';
import { cx } from './cx.ts';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZES: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
};

export type AvatarProps = {
  /** Display name; gives the initials and the colour. */
  name: string;
  /** `xs` 24, `sm` 32, `md` 40, `lg` 56 px. Default `sm`. */
  size?: AvatarSize;
  /**
   * Decorative by default (the name is printed next to it). Set false to
   * expose it as an image named after the person.
   */
  decorative?: boolean;
  className?: string;
};

/** Round initials avatar with a deterministic colour per name. */
export function Avatar({ name, size = 'sm', decorative = true, className }: AvatarProps) {
  return (
    <span
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
      className={cx(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold uppercase text-content-on-accent ring-1 ring-inset ring-content-primary/10',
        SIZES[size],
        className,
      )}
      style={{ background: avatarBackground(name) }}
    >
      {initialsOf(name)}
    </span>
  );
}
