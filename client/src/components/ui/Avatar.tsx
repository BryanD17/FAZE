import { useState } from 'react';
import { avatarBackground, initialsOf } from '../../lib/color.ts';
import { cx } from './cx.ts';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-24 w-24 text-3xl',
};

export type AvatarProps = {
  /** Display name; gives the initials and the colour. */
  name: string;
  /** Picture URL the player set. Falls back to initials when missing or broken. */
  src?: string | null;
  /**
   * Colour of a ring around the avatar (the player's accent on their profile
   * card). A band of card colour sits between ring and picture so it reads on any banner.
   */
  ringColor?: string | null;
  /** `xs` 24, `sm` 32, `md` 40, `lg` 56, `xl` 96 px. Default `sm`. */
  size?: AvatarSize;
  /**
   * Decorative by default (the name is printed next to it). Set false to
   * expose it as an image named after the person.
   */
  decorative?: boolean;
  className?: string;
};

/** Round avatar: the player's picture, or initials on a deterministic colour per name. */
export function Avatar({
  name,
  src,
  ringColor,
  size = 'sm',
  decorative = true,
  className,
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!src && src !== failedSrc;
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name };

  const face = (
    <span
      {...(ringColor ? {} : a11y)}
      className={cx(
        'inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold uppercase text-content-on-accent',
        ringColor
          ? 'h-full w-full border-4 border-surface-raised'
          : 'ring-1 ring-inset ring-content-primary/10',
        !ringColor && SIZES[size],
        !ringColor && className,
      )}
      style={showImage ? undefined : { background: avatarBackground(name) }}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  );

  if (!ringColor) return face;
  return (
    <span
      {...a11y}
      className={cx('inline-flex shrink-0 rounded-full p-[3px]', SIZES[size], className)}
      style={{ backgroundColor: ringColor }}
    >
      {face}
    </span>
  );
}
