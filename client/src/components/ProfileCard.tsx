import { useState, type KeyboardEvent, type ReactNode } from 'react';
import type { ConnectionProvider } from '@faze/shared';

import { DEFAULT_ACCENT, DEFAULT_BANNER, PROVIDERS } from '../lib/connections.ts';
import { formatLongDate } from '../lib/format.ts';
import { GameTile } from './GroupCard.tsx';

export type DisplayConnection = { provider: ConnectionProvider; handle: string };

/** Everything the card draws. Both the editor preview and the member modal fill this in. */
export type DisplayProfile = {
  displayName: string;
  pronouns: string | null;
  bio: string | null;
  avatarUrl: string | null;
  bannerColor: string | null;
  accentColor: string | null;
  memberSince: string | null;
  region: string | null;
  platforms: string[];
  tags: string[];
  micAvailable: boolean;
  mainGame: {
    title: string;
    steamAppId: number | null;
    coverUrl: string | null;
    selfRank: string | null;
    hoursPlayed: number | null;
  } | null;
  connections: DisplayConnection[];
};

export function Avatar({
  name,
  url,
  accent,
  size = 'h-24 w-24 text-4xl',
}: {
  name: string;
  url: string | null;
  accent: string | null;
  size?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = url !== null && url !== '' && failed !== url;
  // Accent ring outside, a band of card colour, then the picture: the ring reads on any banner.
  return (
    <div
      className={`${size} shrink-0 rounded-full p-[3px]`}
      style={{ backgroundColor: accent ?? DEFAULT_ACCENT }}
    >
      <div className="h-full w-full overflow-hidden rounded-full border-4 border-surface-raised bg-surface-overlay">
        {showImage ? (
          <img
            src={url}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => setFailed(url)}
          />
        ) : (
          <span
            aria-hidden
            className="flex h-full w-full items-center justify-center font-display font-bold text-content-primary"
          >
            {name.trim().charAt(0).toUpperCase() || '?'}
          </span>
        )}
      </div>
    </div>
  );
}

export function ProviderTile({ provider }: { provider: ConnectionProvider }) {
  const info = PROVIDERS[provider];
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-xs font-bold text-white ring-1 ring-inset ring-white/15"
      style={{ backgroundColor: info.color }}
    >
      {info.mark}
    </span>
  );
}

function ConnectionRow({ connection }: { connection: DisplayConnection }) {
  const info = PROVIDERS[connection.provider];
  const [copied, setCopied] = useState(false);
  const href = info.url?.(connection.handle);

  async function copy() {
    try {
      await navigator.clipboard.writeText(connection.handle);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the handle is still on screen to select by hand.
    }
  }

  return (
    <li className="flex items-center gap-3">
      <ProviderTile provider={connection.provider} />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-content-faint">{info.label}</p>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex max-w-full items-center gap-1 break-all text-content-primary underline-offset-4 hover:underline"
          >
            {connection.handle}
            <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
              <path
                d="M5 11L11 5M6 5h5v5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="sr-only">(opens {info.label} in a new tab)</span>
          </a>
        ) : (
          <p className="break-all">{connection.handle}</p>
        )}
      </div>
      {!href && (
        <button
          type="button"
          onClick={() => void copy()}
          className="min-h-8 shrink-0 rounded-sm px-2 text-xs text-content-muted hover:bg-surface-overlay hover:text-content-primary"
          aria-label={`Copy ${info.label} name ${connection.handle}`}
        >
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      )}
    </li>
  );
}

function CardSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 font-sans text-sm font-medium tracking-normal text-content-muted">
        {title}
      </h3>
      {children}
    </section>
  );
}

const MIC_ICON = (
  <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
    <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M3 7.5a5 5 0 0010 0M8 12.5v2"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * The left column of a profile: banner, avatar, name and the facts a player
 * chose to show. Used for the live preview and inside the member modal.
 */
export function ProfileCard({
  profile,
  headingId,
  footer,
}: {
  profile: DisplayProfile;
  headingId?: string;
  footer?: ReactNode;
}) {
  const banner = profile.bannerColor ?? DEFAULT_BANNER;
  return (
    <article
      aria-labelledby={headingId}
      className="overflow-hidden rounded-lg border border-subtle bg-surface-raised"
    >
      <div className="h-28" style={{ backgroundColor: banner }} aria-hidden />
      <div className="px-5 pb-5">
        <div className="-mt-12 flex items-end justify-between gap-3">
          <Avatar name={profile.displayName} url={profile.avatarUrl} accent={profile.accentColor} />
          {profile.micAvailable && (
            <span className="mb-1 inline-flex items-center gap-1.5 rounded-sm border border-subtle px-2 py-1 text-xs text-content-muted">
              {MIC_ICON} Mic on
            </span>
          )}
        </div>

        <h2 id={headingId} className="mt-3 break-words text-2xl font-bold">
          {profile.displayName}
        </h2>
        <p className="text-sm text-content-muted">
          {[profile.pronouns, profile.region].filter(Boolean).join(' · ') || ' '}
        </p>

        {(profile.platforms.length > 0 || profile.tags.length > 0) && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Platforms and play style">
            {profile.platforms.map((p) => (
              <li
                key={`p-${p}`}
                className="rounded-sm border border-subtle px-2 py-0.5 text-xs text-content-primary"
              >
                {p}
              </li>
            ))}
            {profile.tags.map((t) => (
              <li
                key={`t-${t}`}
                className="rounded-sm bg-surface-overlay px-2 py-0.5 text-xs text-content-muted"
              >
                {t}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex flex-col gap-4 border-t border-subtle pt-4">
          {profile.bio && (
            <CardSection title="About me">
              <p className="whitespace-pre-line break-words">{profile.bio}</p>
            </CardSection>
          )}
          {profile.mainGame && (
            <CardSection title="Main game">
              <div className="flex items-center gap-3">
                <GameTile
                  title={profile.mainGame.title}
                  steamAppId={profile.mainGame.steamAppId}
                  coverUrl={profile.mainGame.coverUrl}
                  size="h-10 w-10 text-lg"
                />
                <p className="min-w-0 break-words">
                  {profile.mainGame.title}
                  {(profile.mainGame.selfRank || profile.mainGame.hoursPlayed !== null) && (
                    <span className="text-sm text-content-muted">
                      {' · '}
                      {[
                        profile.mainGame.selfRank,
                        profile.mainGame.hoursPlayed !== null
                          ? `${profile.mainGame.hoursPlayed.toLocaleString()} h`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </p>
              </div>
            </CardSection>
          )}
          {profile.memberSince && (
            <CardSection title="Member since">
              <p className="tabular-nums">{formatLongDate(profile.memberSince)}</p>
            </CardSection>
          )}
          {profile.connections.length > 0 && (
            <CardSection title="Connections">
              <ul className="flex flex-col gap-3">
                {profile.connections.map((c) => (
                  <ConnectionRow key={c.provider} connection={c} />
                ))}
              </ul>
            </CardSection>
          )}
          {footer}
        </div>
      </div>
    </article>
  );
}

/** Accessible tabs: arrow keys move between tabs, the panel follows. */
export function Tabs<T extends string>({
  label,
  tabs,
  active,
  onChange,
  idPrefix,
}: {
  label: string;
  tabs: { id: T; label: ReactNode }[];
  active: T;
  onChange: (id: T) => void;
  idPrefix: string;
}) {
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = tabs.findIndex((t) => t.id === active);
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length]!;
    onChange(next.id);
    document.getElementById(`${idPrefix}-tab-${next.id}`)?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className="flex gap-6 border-b border-subtle">
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            id={`${idPrefix}-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={onKeyDown}
            className={`-mb-px min-h-11 border-b-2 font-medium ${
              selected
                ? 'border-accent text-content-primary'
                : 'border-transparent text-content-muted hover:text-content-primary'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
