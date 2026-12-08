import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { initialOf, tileGradient } from '../lib/color.ts';
import type { GroupCard as GroupCardData } from '../lib/types.ts';
import { Avatar, Badge, GameTile, Icon, SlotMeter } from './ui/index.ts';

/**
 * Legacy square game initial (`size` is a Tailwind size class string). Kept
 * for pages not yet on the UI kit; new code uses `GameTile`.
 */
export function GameInitial({ title, size = 'h-14 w-14' }: { title: string; size?: string }) {
  return (
    <div
      aria-hidden
      className={`${size} flex shrink-0 select-none items-center justify-center rounded-sm border border-content-primary/10 text-2xl font-bold text-content-on-accent`}
      style={{ backgroundImage: tileGradient(title) }}
    >
      {initialOf(title)}
    </div>
  );
}

/** "3 / 5" member count text. */
export function memberCountLabel(group: Pick<GroupCardData, 'memberCount' | 'maxMembers'>) {
  return `${group.memberCount} / ${group.maxMembers}`;
}

/** "Open" (success) or "Full" (warn) status badge for a group. */
export function GroupStatusBadge({
  openSlots,
  size = 'sm',
}: {
  openSlots: number;
  size?: 'sm' | 'md';
}) {
  return openSlots === 0 ? (
    <Badge tone="warn" size={size}>
      Full
    </Badge>
  ) : (
    <Badge tone="success" size={size}>
      Open
    </Badge>
  );
}

/**
 * A group as one clickable card (renders an `li`; put it in a `ul`). The
 * whole card is a single link to the group. `children` go at the bottom of
 * the card (e.g. a score line).
 */
export function GroupCard({ group, children }: { group: GroupCardData; children?: ReactNode }) {
  return (
    <li className="flex min-w-0">
      <Link
        to={`/groups/${group.groupId}`}
        className="group flex w-full min-w-0 flex-col rounded border border-subtle bg-surface-raised transition-colors hover:border-strong hover:bg-surface-overlay"
      >
        <div className="flex min-w-0 gap-3.5 p-4 pb-3">
          <GameTile title={group.gameTitle} coverUrl={group.gameCoverUrl} size="md" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex min-w-0 items-start justify-between gap-2">
              <p className="truncate text-sm text-content-muted">{group.gameTitle}</p>
              <GroupStatusBadge openSlots={group.openSlots} />
            </div>
            <p className="line-clamp-2 break-words text-lg font-semibold leading-snug text-content-primary group-hover:text-content-primary">
              {group.title}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-1.5 px-4 pb-3">
          <Badge icon="globe" className="text-content-primary">
            {group.regionCode}
          </Badge>
          {group.platforms.map((platform) => (
            <Badge key={platform}>{platform}</Badge>
          ))}
        </div>

        {children ? <div className="px-4 pb-3">{children}</div> : null}

        <div className="mt-auto flex min-w-0 items-center justify-between gap-3 border-t border-subtle px-4 py-2.5">
          <span className="flex min-w-0 items-center gap-2 text-sm text-content-muted">
            <Avatar name={group.ownerDisplayName} size="xs" />
            <span className="truncate">
              <span className="sr-only">Owner: </span>
              {group.ownerDisplayName}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <Icon name="users" size={14} className="text-content-faint" />
            <SlotMeter memberCount={group.memberCount} maxMembers={group.maxMembers} />
          </span>
        </div>
      </Link>
    </li>
  );
}
