import { TIERS, TIER_LABEL, tierClasses, tierRange } from '../../lib/tier.ts';
import { TierBadge, cx } from '../ui/index.ts';

/** The three score parts, in the same order and colours as `ScoreBreakdown`. */
const PARTS = [
  {
    label: 'Game',
    points: 50,
    bar: 'bg-score-game',
    text: 'text-score-game',
    body: 'You play the game the group is for. All or nothing.',
  },
  {
    label: 'Region',
    points: 20,
    bar: 'bg-score-region',
    text: 'text-score-region',
    body: 'The group plays in your region, so the ping stays low.',
  },
  {
    label: 'Free time',
    points: 30,
    bar: 'bg-score-time',
    text: 'text-score-time',
    body: 'The hours you and the group are both free each week. More overlap, more points.',
  },
] as const;

/** "How the score works": the 50 / 20 / 30 split with the three score colours. */
export function ScoreExplainer({ headingId }: { headingId: string }) {
  return (
    <div className="flex h-full flex-col rounded-lg border border-subtle bg-surface-raised p-5 sm:p-6">
      <h2 id={headingId} className="text-xl font-semibold">
        How the score works
      </h2>
      <p className="mt-1 text-content-muted">
        Every open group gets a score out of 100 from three signals.
      </p>

      {/* The whole 100 as one bar, split 50 / 20 / 30. */}
      <div aria-hidden className="mt-5 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full">
        {PARTS.map((p) => (
          <span key={p.label} className={p.bar} style={{ width: `${p.points}%` }} />
        ))}
      </div>

      <ul className="mt-5 grid gap-3 sm:grid-cols-3">
        {PARTS.map((p) => (
          <li key={p.label} className="rounded border border-subtle bg-surface-sunken/60 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-content-primary">
                <span aria-hidden className={cx('h-2.5 w-2.5 rounded-full', p.bar)} />
                {p.label}
              </span>
              <span className={cx('text-3xl font-bold tabular-nums leading-none', p.text)}>
                {p.points}
                <span className="sr-only"> points</span>
              </span>
            </div>
            <p className="mt-3 text-sm text-content-muted">{p.body}</p>
          </li>
        ))}
      </ul>

      <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-subtle pt-4 text-sm text-content-muted lg:mt-auto">
        <span>Example:</span>
        <span className="font-semibold tabular-nums text-score-game">50</span>
        <span>+</span>
        <span className="font-semibold tabular-nums text-score-region">20</span>
        <span>+</span>
        <span className="font-semibold tabular-nums text-score-time">24</span>
        <span>=</span>
        <span className="font-semibold tabular-nums text-content-primary">94</span>
        <TierBadge tier="S" size="sm" showLabel />
      </p>
    </div>
  );
}

/** The S/A/B/C/D tier legend as tinted rows, best first. */
export function TierLegend({ headingId }: { headingId: string }) {
  return (
    <div className="flex h-full flex-col rounded-lg border border-subtle bg-surface-raised p-5 sm:p-6">
      <h2 id={headingId} className="text-xl font-semibold">
        Match tiers
      </h2>
      <p className="mt-1 text-content-muted">
        Each score gets a letter, so the best fits stand out.
      </p>
      <ul className="mt-5 flex flex-col gap-1.5">
        {TIERS.map((tier) => {
          const c = tierClasses(tier);
          return (
            <li
              key={tier}
              className={cx(
                'flex items-center gap-3 rounded-sm border-l-[3px] py-2 pl-2.5 pr-3',
                c.tint,
                c.border,
              )}
            >
              <TierBadge tier={tier} />
              <span className="flex-1 font-medium text-content-primary">{TIER_LABEL[tier]}</span>
              <span className="text-sm tabular-nums text-content-muted">{tierRange(tier)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
