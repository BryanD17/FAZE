import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ConnectionProvider } from '@faze/shared';

import { api } from '../../lib/api.ts';
import { useAuth } from '../../lib/auth.tsx';
import type { Lookups } from '../../lib/types.ts';
import { Badge, Dialog, ErrorNotice, GameTile, Skeleton, SkeletonText, Tabs } from '../ui/index.ts';
import { ProfileCard, type DisplayProfile } from './ProfileCard.tsx';

type PublicGame = {
  id: number;
  title: string;
  coverUrl: string | null;
  steamAppId: number | null;
  selfRank: string | null;
  hoursPlayed: number | null;
  goal: string;
  isPrimary: boolean;
};

export type PublicProfile = {
  userId: number;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  bannerColor: string | null;
  accentColor: string | null;
  pronouns: string | null;
  memberSince: string;
  regionCode: string | null;
  micAvailable: boolean;
  platforms: string[];
  tags: string[];
  connections: { provider: ConnectionProvider; handle: string }[];
  games: PublicGame[];
  groupsInCommon: {
    groupId: number;
    title: string;
    gameTitle: string;
    gameSteamAppId: number | null;
  }[];
};

const GOALS: Record<string, string> = {
  casual: 'Casual',
  ranked: 'Ranked',
  learning: 'Learning',
  completionist: 'Completionist',
  content: 'Making content',
};

/** Turns the API's slugs and codes into the names people read. */
export function toDisplay(p: PublicProfile, lookups: Lookups | null): DisplayProfile {
  const name = (list: { slug: string; name: string }[] | undefined, slug: string) =>
    list?.find((item) => item.slug === slug)?.name ?? slug;
  const main = p.games.find((g) => g.isPrimary) ?? null;
  return {
    displayName: p.displayName,
    pronouns: p.pronouns,
    bio: p.bio,
    avatarUrl: p.avatarUrl,
    bannerColor: p.bannerColor,
    accentColor: p.accentColor,
    memberSince: p.memberSince,
    region: lookups?.regions.find((r) => r.code === p.regionCode)?.name ?? p.regionCode,
    platforms: p.platforms.map((s) => name(lookups?.platforms, s)),
    tags: p.tags.map((s) => name(lookups?.tags, s)),
    micAvailable: p.micAvailable,
    mainGame: main
      ? {
          title: main.title,
          steamAppId: main.steamAppId,
          coverUrl: main.coverUrl,
          selfRank: main.selfRank,
          hoursPlayed: main.hoursPlayed,
        }
      : null,
    connections: p.connections,
  };
}

function GamesPanel({ games }: { games: PublicGame[] }) {
  if (games.length === 0) return <p className="text-sm text-content-muted">No games listed yet.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {games.map((g) => (
        <li
          key={g.id}
          className="flex items-center gap-3 rounded border border-subtle bg-surface p-3"
        >
          <GameTile title={g.title} coverUrl={g.coverUrl} steamAppId={g.steamAppId} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 break-words font-semibold">
              {g.title}
              {g.isPrimary && <Badge tone="accent">Main</Badge>}
            </p>
            <p className="text-sm text-content-muted">
              {[
                GOALS[g.goal] ?? g.goal,
                g.selfRank,
                g.hoursPlayed !== null ? `${g.hoursPlayed.toLocaleString()} h played` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function GroupsPanel({
  groups,
  isSelf,
  onNavigate,
}: {
  groups: PublicProfile['groupsInCommon'];
  isSelf: boolean;
  onNavigate: () => void;
}) {
  if (isSelf) {
    return (
      <p className="text-sm text-content-muted">
        This is your own profile. Other players see the groups you share with them here.
      </p>
    );
  }
  if (groups.length === 0) {
    return <p className="text-sm text-content-muted">You are not in any groups together yet.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {groups.map((g) => (
        <li key={g.groupId}>
          <Link
            to={`/groups/${g.groupId}`}
            onClick={onNavigate}
            className="flex items-center gap-3 rounded border border-subtle bg-surface p-3 hover:border-strong hover:bg-surface-overlay"
          >
            <GameTile title={g.gameTitle} steamAppId={g.gameSteamAppId} size="sm" />
            <div className="min-w-0">
              <p className="text-sm text-content-muted">{g.gameTitle}</p>
              <p className="break-words font-semibold">{g.title}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A player's full profile in a dialog: their card, then their games and the groups you share. */
export function ProfileModal({
  displayName,
  onClose,
}: {
  displayName: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<{ profile: PublicProfile; lookups: Lookups } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<'games' | 'groups'>('games');
  const { state } = useAuth();
  const isSelf = state.status === 'signedIn' && state.user.displayName === displayName;

  useEffect(() => {
    let cancelled = false;
    setError(null);
    Promise.all([
      api<PublicProfile>(`/profile/${encodeURIComponent(displayName)}`),
      api<Lookups>('/lookups'),
    ])
      .then(([profile, lookups]) => {
        if (!cancelled) setData({ profile, lookups });
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [displayName, attempt]);

  const profile = data?.profile;

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${displayName}'s profile`}
      size="lg"
      className="sm:max-w-4xl"
    >
      {error ? (
        <ErrorNotice
          title="Could not load this profile."
          error={error}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : !profile ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-4">
          <span className="sr-only">Loading profile…</span>
          <Skeleton className="h-24 w-full" rounded="md" />
          <SkeletonText lines={4} />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <ProfileCard profile={toDisplay(profile, data.lookups)} />
          <div className="min-w-0">
            <Tabs
              label={`${profile.displayName}'s activity`}
              value={tab}
              onChange={setTab}
              panelClassName="pt-4"
              items={[
                {
                  id: 'games',
                  label: 'Games',
                  count: profile.games.length,
                  panel: <GamesPanel games={profile.games} />,
                },
                {
                  id: 'groups',
                  label: 'Groups in common',
                  count: profile.groupsInCommon.length,
                  panel: (
                    <GroupsPanel
                      groups={profile.groupsInCommon}
                      isSelf={isSelf}
                      onNavigate={onClose}
                    />
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}
    </Dialog>
  );
}
