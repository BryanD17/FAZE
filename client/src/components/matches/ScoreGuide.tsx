import { SCORE_MAX } from '../../lib/score.ts';
import { TIER_LABEL, TIERS, tierRange } from '../../lib/tier.ts';
import { Card, CardHeader, cx, LinkButton, SCORE_PARTS, TierBadge } from '../ui/index.ts';

const PART_HELP: Record<(typeof SCORE_PARTS)[number]['key'], string> = {
  game: 'The group plays one of your favourite games.',
  region: 'The group is in your region.',
  freeTime:
    'Hours your weekly free time overlaps the group’s members. 10 hours or more earns all 30.',
};

/** Right-rail card: the three score parts and the tier legend. */
export function ScoreGuide() {
  return (
    <Card as="section" aria-labelledby="score-guide-title">
      <CardHeader title="How the score works" titleId="score-guide-title" icon="info" />
      <ul className="flex flex-col gap-3">
        {SCORE_PARTS.map(({ key, label, bar }) => (
          <li key={key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium text-content-primary">
                <span aria-hidden className={cx('inline-block h-2.5 w-2.5 rounded-full', bar)} />
                {label}
              </span>
              <span className="tabular-nums text-content-muted">
                <span className="font-semibold text-content-primary">{SCORE_MAX[key]}</span> pts
              </span>
            </div>
            <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-surface-overlay">
              <div className={cx('h-full', bar)} style={{ width: `${SCORE_MAX[key]}%` }} />
            </div>
            <p className="text-xs text-content-muted">{PART_HELP[key]}</p>
          </li>
        ))}
      </ul>

      <h3 className="mb-2 mt-5 border-t border-subtle pt-4 text-sm font-semibold">Tiers</h3>
      <ul className="flex flex-col gap-1.5">
        {TIERS.map((tier) => (
          <li key={tier} className="flex items-center gap-2.5 text-sm">
            <TierBadge tier={tier} size="sm" />
            <span className="flex-1 text-content-primary">{TIER_LABEL[tier]}</span>
            <span className="tabular-nums text-content-muted">{tierRange(tier)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Right-rail card linking to the profile. */
export function ImproveMatchesCard() {
  return (
    <Card as="section" aria-labelledby="improve-matches-title">
      <CardHeader
        title="Improve your matches"
        titleId="improve-matches-title"
        icon="sparkles"
        description="More games, your region and your weekly free time all raise your scores."
      />
      <LinkButton to="/profile" variant="secondary" size="sm" trailingIcon="arrow-right">
        Edit your profile
      </LinkButton>
    </Card>
  );
}
