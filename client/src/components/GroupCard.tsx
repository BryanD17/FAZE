import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { steamCoverUrl, steamHeaderUrl } from '../lib/steam.ts';
import type { GroupCard as GroupCardData } from '../lib/types.ts';

/**
 * A game's cover art in a fixed square. Tries RAWG art when the enrichment
 * found it, then Steam's tall library cover, then Steam's wide header (older
 * games often lack the tall one), then falls back to the first letter.
 * Decorative: the title is always shown as text next to it.
 */
export function GameTile({
  title,
  steamAppId,
  coverUrl = null,
  size = 'h-14 w-14 text-2xl',
}: {
  title: string;
  steamAppId: number | null | undefined;
  coverUrl?: string | null;
  size?: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const url =
    [coverUrl || null, steamCoverUrl(steamAppId), steamHeaderUrl(steamAppId)].find(
      (u): u is string => u !== null && !failed.includes(u),
    ) ?? null;
  return (
    <div
      aria-hidden
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-sm border border-subtle bg-surface-overlay font-semibold text-content-muted`}
    >
      {url ? (
        <img
          key={url}
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailed((list) => [...list, url])}
        />
      ) : (
        title.trim().charAt(0).toUpperCase() || '?'
      )}
    </div>
  );
}

export function memberCountLabel(group: Pick<GroupCardData, 'memberCount' | 'maxMembers'>) {
  return `${group.memberCount} / ${group.maxMembers}`;
}

export function GroupCard({
  group,
  linkState,
  children,
}: {
  group: GroupCardData;
  /** Passed to the group page, e.g. the match, so it can show why the group was suggested. */
  linkState?: unknown;
  children?: ReactNode;
}) {
  const full = group.openSlots === 0;
  return (
    <li>
      <Link
        to={`/groups/${group.groupId}`}
        state={linkState}
        className="flex gap-4 rounded border border-subtle bg-surface-raised p-4 hover:bg-surface-overlay"
      >
        <GameTile
          title={group.gameTitle}
          steamAppId={group.gameSteamAppId}
          coverUrl={group.gameCoverUrl}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate text-sm text-content-muted">{group.gameTitle}</p>
          <p className="break-words text-lg font-semibold leading-snug">{group.title}</p>
          <p className="text-sm text-content-muted">
            {group.regionCode} · <span className="tabular-nums">{memberCountLabel(group)}</span>{' '}
            members
            {full && (
              <span className="ml-2 rounded-sm border border-subtle px-1.5 text-xs">Full</span>
            )}
          </p>
          {children}
        </div>
      </Link>
    </li>
  );
}
