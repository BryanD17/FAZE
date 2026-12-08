import { useState } from 'react';
import { initialOf, tileGradient } from '../../lib/color.ts';
import { steamCoverUrl, steamHeaderUrl } from '../../lib/steam.ts';
import { cx } from './cx.ts';

export type GameTileSize = 'sm' | 'md' | 'lg' | 'xl';

// Portrait 3:4, like box art.
const SIZES: Record<GameTileSize, { box: string; letter: string }> = {
  sm: { box: 'h-12 w-9 rounded-xs', letter: 'text-lg' },
  md: { box: 'h-16 w-12 rounded-sm', letter: 'text-2xl' },
  lg: { box: 'h-24 w-18 rounded', letter: 'text-3xl' },
  xl: { box: 'h-48 w-36 rounded-lg', letter: 'text-4xl' },
};

export type GameTileProps = {
  /** Game title: the alt text, the generated colour and the letter. */
  title: string;
  /** Cover image URL from the API (`gameCoverUrl`); null or failing falls back to the generated tile. */
  coverUrl?: string | null;
  /**
   * Steam app ID (`gameSteamAppId`). When there is no cover, or it fails, the
   * tile tries Steam's library cover, then its store header. Built here, never stored.
   */
  steamAppId?: number | null;
  /** `sm` 36×48, `md` 48×64, `lg` 72×96, `xl` 144×192 px. Default `md`. */
  size?: GameTileSize;
  /**
   * Decorative by default (the title is printed next to it). Set false when
   * the tile stands alone, so the image is named after the game.
   */
  decorative?: boolean;
  className?: string;
};

/**
 * Game art tile. Tries the cover, then Steam's library cover, then Steam's
 * header, skipping any that fail to load; after that, a gradient
 * generated from the title with its first letter (white on a dark hue,
 * at least 5 : 1).
 */
export function GameTile({
  title,
  coverUrl,
  steamAppId,
  size = 'md',
  decorative = true,
  className,
}: GameTileProps) {
  // URLs that failed to load, so the next one in the chain is tried.
  const [failed, setFailed] = useState<string[]>([]);
  const src = [coverUrl, steamCoverUrl(steamAppId), steamHeaderUrl(steamAppId)].find(
    (url): url is string => !!url && !failed.includes(url),
  );
  const { box, letter } = SIZES[size];
  const frame = cx(
    'relative shrink-0 overflow-hidden border border-content-primary/10 bg-surface-overlay',
    box,
    className,
  );

  if (src) {
    return (
      <img
        key={src}
        src={src}
        alt={decorative ? '' : title}
        loading="lazy"
        decoding="async"
        onError={() => setFailed((list) => [...list, src])}
        className={cx(frame, 'object-cover')}
      />
    );
  }

  return (
    <div
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': title })}
      className={cx(frame, 'flex select-none items-center justify-center')}
      style={{ backgroundImage: tileGradient(title) }}
    >
      {/* Soft top highlight so the tile reads as a surface, not a flat swatch. */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-content-primary/10 to-transparent" />
      <span className={cx('relative font-bold text-content-on-accent drop-shadow', letter)}>
        {initialOf(title)}
      </span>
    </div>
  );
}
