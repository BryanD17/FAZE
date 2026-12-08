import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ConnectionProvider } from '@faze/shared';

import { api } from '../lib/api.ts';
import type { Lookups } from '../lib/types.ts';
import { GameTile } from './GroupCard.tsx';
import { ErrorNotice, Loading } from './LoadState.tsx';
import { ProfileCard, Tabs, type DisplayProfile } from './ProfileCard.tsx';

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
  const name = <T extends { slug: string; name: string }>(list: T[] | undefined, slug: string) =>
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

/**
 * A player's full profile in a modal. Built on the native <dialog>: it traps
 * focus, closes on Escape and hands focus back to the button that opened it.
 */
export function ProfileModal({
  displayName,
  onClose,
}: {
  displayName: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [data, setData] = useState<{ profile: PublicProfile; lookups: Lookups } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<'games' | 'groups'>('games');

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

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
    <dialog
      ref={dialog}
      aria-labelledby={headingId}
      onClose={onClose}
      // A click on the dimmed backdrop lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
      className="w-[min(60rem,calc(100vw-2rem))] max-w-none rounded-lg border border-subtle bg-surface p-0 text-content-primary shadow-raised backdrop:bg-surface/80 backdrop:backdrop-blur-sm"
    >
      <div className="relative max-h-[calc(100vh-4rem)] overflow-y-auto p-4 sm:p-6">
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Close profile"
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-sm bg-surface/80 text-content-muted hover:bg-surface-overlay hover:text-content-primary"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none">
            <path
              d="M3 3l10 10M13 3L3 13"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>

        {error ? (
          <div className="pr-12">
            <h2 id={headingId} className="mb-3 text-xl font-semibold">
              {displayName}
            </h2>
            <ErrorNotice error={error} onRetry={() => setAttempt((n) => n + 1)} />
          </div>
        ) : !profile ? (
          <div className="pr-12">
            <h2 id={headingId} className="sr-only">
              {displayName}
            </h2>
            <Loading label="Loading profile…" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <ProfileCard profile={toDisplay(profile, data.lookups)} headingId={headingId} />

            <div className="min-w-0 md:pt-2">
              <Tabs
                label={`${profile.displayName}'s activity`}
                idPrefix={`pm-${profile.userId}`}
                active={tab}
                onChange={setTab}
                tabs={[
                  { id: 'games', label: `Games · ${profile.games.length}` },
                  { id: 'groups', label: `Groups in common · ${profile.groupsInCommon.length}` },
                ]}
              />
              <div
                role="tabpanel"
                id={`pm-${profile.userId}-panel-${tab}`}
                aria-labelledby={`pm-${profile.userId}-tab-${tab}`}
                className="pt-4"
              >
                {tab === 'games' ? (
                  profile.games.length === 0 ? (
                    <p className="text-content-muted">No games listed yet.</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {profile.games.map((g) => (
                        <li
                          key={g.id}
                          className="flex items-center gap-3 rounded border border-subtle bg-surface-raised p-3"
                        >
                          <GameTile
                            title={g.title}
                            steamAppId={g.steamAppId}
                            coverUrl={g.coverUrl}
                            size="h-12 w-12 text-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="break-words font-semibold">
                              {g.title}
                              {g.isPrimary && (
                                <span className="ml-2 rounded-sm border border-accent px-1.5 align-middle text-xs font-normal text-accent">
                                  Main
                                </span>
                              )}
                            </p>
                            <p className="text-sm text-content-muted">
                              {[
                                GOALS[g.goal] ?? g.goal,
                                g.selfRank,
                                g.hoursPlayed !== null
                                  ? `${g.hoursPlayed.toLocaleString()} h played`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )
                ) : profile.groupsInCommon.length === 0 ? (
                  <p className="text-content-muted">You are not in any groups together yet.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {profile.groupsInCommon.map((g) => (
                      <li key={g.groupId}>
                        <Link
                          to={`/groups/${g.groupId}`}
                          onClick={() => dialog.current?.close()}
                          className="flex items-center gap-3 rounded border border-subtle bg-surface-raised p-3 hover:bg-surface-overlay"
                        >
                          <GameTile
                            title={g.gameTitle}
                            steamAppId={g.gameSteamAppId}
                            size="h-12 w-12 text-xl"
                          />
                          <div className="min-w-0">
                            <p className="text-sm text-content-muted">{g.gameTitle}</p>
                            <p className="break-words font-semibold">{g.title}</p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
