import { Link } from 'react-router-dom';
import { tierClasses, tierOf, type Tier } from '../../lib/tier.ts';
import type { MatchCard } from '../../lib/types.ts';
import {
  cx,
  GameTile,
  Icon,
  ScoreBreakdown,
  ScoreRing,
  SlotMeter,
  TierBadge,
} from '../ui/index.ts';

/** Faint tier wash from the left edge, S and A rows only (full class strings for Tailwind). */
const ROW_WASH: Partial<Record<Tier, string>> = {
  S: 'bg-gradient-to-r from-tier-s/15 via-tier-s/5 to-transparent',
  A: 'bg-gradient-to-r from-tier-a/15 via-tier-a/5 to-transparent',
};

const PLATFORM_NAMES: Record<string, string> = {
  pc: 'PC',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  switch: 'Switch',
  mobile: 'Mobile',
};

/** Display name for a platform slug from the API ("pc" → "PC"). */
export function platformName(slug: string) {
  return PLATFORM_NAMES[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}

export type MatchRowProps = {
  match: MatchCard;
  /** 1-based rank in the list. */
  rank: number;
  /** One-line reason ("Same game, same region, 12 h in common"). */
  reason: string;
};

/**
 * One ranked match: the whole row is a single link to the group. Tier colour
 * on the left edge; S and A rows get a faint tier wash, so secondary text on
 * them is content-muted (never faint).
 */
export function MatchRow({ match: m, rank, reason }: MatchRowProps) {
  const tier = tierOf(m.score);
  const t = tierClasses(tier);
  const wash = ROW_WASH[tier];

  return (
    <li>
      <Link
        to={`/groups/${m.groupId}`}
        className={cx(
          'group relative grid items-center gap-x-3 gap-y-2.5 overflow-hidden rounded border border-subtle bg-surface-raised py-3 pl-4 pr-3 transition-colors hover:border-strong hover:bg-surface-overlay sm:gap-x-4 sm:pr-4',
          'grid-cols-[auto_auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_auto_minmax(0,1fr)_15.5rem_auto] lg:grid-cols-[auto_auto_minmax(0,1fr)_16.5rem_auto]',
        )}
      >
        {wash ? (
          <span aria-hidden className={cx('pointer-events-none absolute inset-0', wash)} />
        ) : null}
        {/* Tier colour on the left edge. */}
        <span aria-hidden className={cx('absolute inset-y-0 left-0 w-1', t.fill)} />

        <span
          className={cx(
            'relative w-7 text-center text-base font-bold tabular-nums sm:w-8 sm:text-lg',
            rank <= 3 ? 'text-content-primary' : 'text-content-muted',
          )}
        >
          <span className="sr-only">Rank </span>#{rank}
        </span>

        <GameTile title={m.gameTitle} coverUrl={m.gameCoverUrl} size="md" className="relative" />

        <div className="relative flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-sm text-content-muted">{m.gameTitle}</p>
          <p
            className="line-clamp-2 break-words text-base font-semibold leading-snug text-content-primary sm:line-clamp-none sm:truncate sm:text-lg"
            title={m.title}
          >
            {m.title}
          </p>
          <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-content-muted">
            <SlotMeter memberCount={m.memberCount} maxMembers={m.maxMembers} />
            <span className="inline-flex shrink-0 items-center gap-1">
              <Icon name="globe" size={12} />
              <span className="sr-only">Region </span>
              {m.regionCode}
            </span>
            {m.platforms.length > 0 ? (
              <span className="inline-flex min-w-0 items-center gap-1">
                <Icon name="monitor" size={12} />
                <span className="truncate">{m.platforms.map(platformName).join(' · ')}</span>
              </span>
            ) : null}
          </p>
        </div>

        <div className="relative order-last col-span-full min-w-0 sm:order-none sm:col-span-1">
          <p className="truncate text-sm font-medium text-content-primary" title={reason}>
            {reason}
          </p>
          <ScoreBreakdown match={m} className="[&_ul]:gap-x-3" />
        </div>

        <div className="relative mr-1 self-center">
          <ScoreRing score={m.score} size="sm" className="sm:hidden" />
          <ScoreRing score={m.score} size="md" className="hidden sm:inline-flex" />
          {/* The ring's accessible name already says the tier; hide the badge's copy. */}
          <span aria-hidden className="absolute -bottom-1 -right-1.5 flex">
            <TierBadge tier={tier} size="sm" className="rounded-xs ring-2 ring-surface-raised" />
          </span>
        </div>
      </Link>
    </li>
  );
}
