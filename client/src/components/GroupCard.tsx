import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { initialOf, tileGradient } from '../lib/color.ts';
import type { GroupCard as GroupCardData } from '../lib/types.ts';
import { GameTile } from './ui/GameTile.tsx';
import { SlotMeter } from './ui/SlotMeter.tsx';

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

/**
 * A group as a clickable list row (renders an `li`). `children` go under the
 * meta line (Matches puts the score there).
 */
export function GroupCard({ group, children }: { group: GroupCardData; children?: ReactNode }) {
  return (
    <li>
      <Link
        to={`/groups/${group.groupId}`}
        className="flex gap-4 rounded border border-subtle bg-surface-raised p-4 transition-colors hover:border-strong hover:bg-surface-overlay"
      >
        <GameTile title={group.gameTitle} coverUrl={group.gameCoverUrl} size="md" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate text-sm text-content-muted">{group.gameTitle}</p>
          <p className="truncate text-lg font-semibold">{group.title}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-content-muted">
            <span>{group.regionCode}</span>
            <SlotMeter memberCount={group.memberCount} maxMembers={group.maxMembers} />
          </p>
          {children}
        </div>
      </Link>
    </li>
  );
}
