import { Link } from 'react-router-dom';
import { GroupCard } from '../components/GroupCard.tsx';
import { Empty, ErrorNotice, Loading } from '../components/LoadState.tsx';
import { ScoreBreakdown } from '../components/ui/ScoreBreakdown.tsx';
import type { MatchCard } from '../lib/types.ts';
import { useApi } from '../lib/useApi.ts';

// ScoreBreakdown moved to the UI kit; re-exported here for existing imports (pages/Home.tsx).
export { ScoreBreakdown };

function formatHours(hours: number) {
  return hours < 0.1 ? 'under 0.1' : String(Math.round(hours * 10) / 10);
}

export function matchReason(match: Pick<MatchCard, 'sameGame' | 'sameRegion' | 'overlapHours'>) {
  const parts: string[] = [];
  if (match.sameGame) parts.push('same game');
  if (match.sameRegion) parts.push('same region');
  if (match.overlapHours > 0) parts.push(`${formatHours(match.overlapHours)} h in common`);
  const reason = parts.join(', ');
  return reason.charAt(0).toUpperCase() + reason.slice(1);
}

export function Matches() {
  const { data, error, reload } = useApi<{ matches: MatchCard[] }>('/matches');

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-semibold">Matches</h1>
      <p className="mb-6 text-content-muted">Open groups ranked for you, best first.</p>

      {error ? (
        <ErrorNotice error={error} onRetry={reload} />
      ) : !data ? (
        <Loading label="Finding your matches…" />
      ) : data.matches.length === 0 ? (
        <Empty>
          No matches yet. Add a game, a region and weekly times on your{' '}
          <Link to="/profile" className="text-accent hover:text-accent-hover">
            profile
          </Link>
          .
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.matches.map((m) => (
            <GroupCard key={m.groupId} group={m}>
              <p className="text-sm">
                <span className="font-semibold tabular-nums text-accent">{m.score} / 100</span>
                <span className="text-content-muted"> · {matchReason(m)}</span>
              </p>
              <ScoreBreakdown match={m} />
            </GroupCard>
          ))}
        </ul>
      )}
    </main>
  );
}
