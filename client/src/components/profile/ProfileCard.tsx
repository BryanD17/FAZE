import { useState, type ReactNode } from 'react';
import type { ConnectionProvider } from '@faze/shared';

import { DEFAULT_ACCENT, DEFAULT_BANNER, PROVIDERS } from '../../lib/connections.ts';
import { formatLongDate } from '../../lib/format.ts';
import { Avatar, GameTile, Icon } from '../ui/index.ts';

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

/** The service's mark on its own brand colour (brand data, not a FAZE theme colour). */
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

/** One listed account: a link when the service has public pages, otherwise a copy button. */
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
            className="inline-flex max-w-full items-center gap-1 break-all text-sm text-content-primary underline-offset-4 hover:underline"
          >
            {connection.handle}
            <Icon name="external" size={14} className="shrink-0 text-content-muted" />
            <span className="sr-only">(opens {info.label} in a new tab)</span>
          </a>
        ) : (
          <p className="break-all text-sm">{connection.handle}</p>
        )}
      </div>
      {!href && (
        <button
          type="button"
          onClick={() => void copy()}
          className="min-h-8 shrink-0 rounded-sm px-2 text-xs text-content-muted hover:bg-surface-overlay hover:text-content-primary"
          aria-label={`Copy ${info.label} name ${connection.handle}`}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      )}
      <span role="status" className="sr-only">
        {copied ? `Copied ${info.label} name` : ''}
      </span>
    </li>
  );
}

function CardSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-content-faint">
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
  const main = profile.mainGame;
  const mainFacts = main
    ? [main.selfRank, main.hoursPlayed !== null ? `${main.hoursPlayed.toLocaleString()} h` : null]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <article
      aria-labelledby={headingId}
      className="overflow-hidden rounded-lg border border-subtle bg-surface-raised"
    >
      <div
        aria-hidden
        className="h-24"
        style={{ backgroundColor: profile.bannerColor ?? DEFAULT_BANNER }}
      />
      <div className="px-5 pb-5">
        <div className="-mt-12 flex items-end justify-between gap-3">
          <Avatar
            name={profile.displayName}
            src={profile.avatarUrl}
            ringColor={profile.accentColor ?? DEFAULT_ACCENT}
            size="xl"
          />
          {profile.micAvailable && (
            <span className="mb-1 inline-flex items-center gap-1.5 rounded-sm border border-subtle px-2 py-1 text-xs text-content-muted">
              {MIC_ICON} Mic on
            </span>
          )}
        </div>

        <h2 id={headingId} className="mt-3 break-words text-xl font-bold">
          {profile.displayName}
        </h2>
        {(profile.pronouns || profile.region) && (
          <p className="text-sm text-content-muted">
            {[profile.pronouns, profile.region].filter(Boolean).join(' · ')}
          </p>
        )}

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
              <p className="whitespace-pre-line break-words text-sm">{profile.bio}</p>
            </CardSection>
          )}
          {main && (
            <CardSection title="Main game">
              <div className="flex items-center gap-3">
                <GameTile
                  title={main.title}
                  steamAppId={main.steamAppId}
                  coverUrl={main.coverUrl}
                  size="sm"
                />
                <p className="min-w-0 break-words text-sm">
                  {main.title}
                  {mainFacts && <span className="text-content-muted"> · {mainFacts}</span>}
                </p>
              </div>
            </CardSection>
          )}
          {profile.memberSince && (
            <CardSection title="Member since">
              <p className="text-sm tabular-nums">{formatLongDate(profile.memberSince)}</p>
            </CardSection>
          )}
          {profile.connections.length > 0 && (
            <CardSection title="Connections">
              <ul className="flex flex-col gap-3">
                {profile.connections.map((c) => (
                  <ConnectionRow key={c.provider} connection={c} />
                ))}
              </ul>
              <p className="mt-2 text-xs text-content-faint">
                As typed by the player, not verified.
              </p>
            </CardSection>
          )}
          {footer}
        </div>
      </div>
    </article>
  );
}
