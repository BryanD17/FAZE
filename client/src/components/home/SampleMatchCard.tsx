import {
  Avatar,
  Badge,
  GameTile,
  Icon,
  ScoreBreakdown,
  ScoreRing,
  SlotMeter,
  TierBadge,
  cx,
} from '../ui/index.ts';

/** The example match shown on the home page, so a visitor sees what FAZE gives them. */
const SAMPLE = {
  game: 'HELLDIVERS™ 2',
  title: 'Evening drops, Difficulty 7+',
  region: 'EU-West',
  memberCount: 4,
  maxMembers: 6,
  score: 94,
  sameGame: true,
  sameRegion: true,
  reason: 'Same game, same region, 8 h in common',
  members: ['Kai Novak', 'Lena Brandt', 'Tomás Ruiz', 'Ines Duarte'],
} as const;

/**
 * A static match card built from the real kit pieces (GameTile, TierBadge,
 * ScoreRing, ScoreBreakdown, SlotMeter). Purely illustrative: nothing in it
 * is interactive.
 */
export function SampleMatchCard({ className }: { className?: string }) {
  return (
    <div className={cx('relative w-full max-w-[440px]', className)}>
      {/* Soft violet glow and a second card peeking out behind, so the sample reads as lifted. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-8 rounded-full bg-accent/20 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute inset-x-6 -bottom-3 top-6 rounded-lg border border-subtle bg-surface-raised/70"
      />
      <figure className="relative overflow-hidden rounded-lg border border-strong/60 bg-surface-raised shadow-overlay">
        <div className="flex items-center justify-between gap-3 border-b border-subtle bg-surface-sunken/60 px-4 py-2.5 sm:px-5">
          <figcaption className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-content-muted">
            <Icon name="sparkles" size={14} className="text-accent" />
            Example match
          </figcaption>
          <span className="text-xs tabular-nums text-content-muted">Rank #1 of 12</span>
        </div>

        <div className="relative p-4 sm:p-5">
          {/* Tier tint on the left edge, like a ranked row. */}
          <span aria-hidden className="absolute inset-y-4 left-0 w-1 rounded-r-full bg-tier-s" />
          <div className="flex gap-4">
            <GameTile title={SAMPLE.game} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate text-sm text-content-muted">{SAMPLE.game}</p>
              <p className="mt-0.5 text-lg font-semibold leading-snug text-content-primary">
                {SAMPLE.title}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-content-muted">
                <span className="inline-flex items-center gap-1">
                  <Icon name="globe" size={14} />
                  {SAMPLE.region}
                </span>
                <SlotMeter memberCount={SAMPLE.memberCount} maxMembers={SAMPLE.maxMembers} />
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-2">
              <ScoreRing score={SAMPLE.score} />
              <TierBadge score={SAMPLE.score} size="sm" />
            </div>
          </div>

          <p className="mt-4 text-sm text-content-primary">
            <span className="font-semibold tabular-nums text-tier-s">{SAMPLE.score} / 100</span>
            <span className="text-content-muted"> · {SAMPLE.reason}</span>
          </p>
          <ScoreBreakdown match={SAMPLE} className="mt-2.5" />

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-subtle pt-3.5">
            <div className="flex items-center">
              {SAMPLE.members.map((name, i) => (
                <Avatar
                  key={name}
                  name={name}
                  size="xs"
                  className={cx('ring-2 ring-surface-raised', i > 0 && '-ml-1.5')}
                />
              ))}
              <span className="ml-2.5 text-xs text-content-muted">4 in the group</span>
            </div>
            <Badge tone="success" icon="check">
              2 slots open
            </Badge>
          </div>
        </div>
      </figure>
    </div>
  );
}
