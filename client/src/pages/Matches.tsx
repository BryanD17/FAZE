import { MatchRow } from '../components/matches/MatchRow.tsx';
import { ImproveMatchesCard, ScoreGuide } from '../components/matches/ScoreGuide.tsx';
import {
  EmptyState,
  ErrorNotice,
  LinkButton,
  PageHeader,
  ScoreBreakdown,
  Skeleton,
  StatTile,
  TierBadge,
} from '../components/ui/index.ts';
import { tierOf } from '../lib/tier.ts';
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
    <main className="mx-auto w-full max-w-content px-4 py-8 sm:px-6">
      <PageHeader
        icon="target"
        title="Matches"
        description="Open groups ranked for you, best first."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {error ? (
            <ErrorNotice error={error} onRetry={reload} />
          ) : !data ? (
            <MatchesSkeleton />
          ) : data.matches.length === 0 ? (
            <EmptyState
              icon="target"
              action={
                <LinkButton to="/profile" variant="primary" leadingIcon="user">
                  Go to your profile
                </LinkButton>
              }
            >
              No matches yet. Add a game, a region and weekly times on your profile.
            </EmptyState>
          ) : (
            <>
              <MatchStats matches={data.matches} />
              <section aria-labelledby="ranked-title" className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <h2
                    id="ranked-title"
                    className="text-sm font-semibold uppercase tracking-wide text-content-muted"
                  >
                    Ranked for you
                  </h2>
                  <p className="hidden text-xs text-content-muted sm:block">
                    Score out of 100 · higher is better
                  </p>
                </div>
                <ol className="flex flex-col gap-2">
                  {data.matches.map((m, i) => (
                    <MatchRow key={m.groupId} match={m} rank={i + 1} reason={matchReason(m)} />
                  ))}
                </ol>
              </section>
            </>
          )}
        </div>

        <aside
          aria-label="About your matches"
          className="flex flex-col gap-4 lg:sticky lg:top-[4.5rem]"
        >
          <ScoreGuide />
          <ImproveMatchesCard />
        </aside>
      </div>
    </main>
  );
}

function MatchStats({ matches }: { matches: MatchCard[] }) {
  const best = matches.reduce((max, m) => Math.max(max, m.score), 0);
  const s = matches.filter((m) => tierOf(m.score) === 'S').length;
  const a = matches.filter((m) => tierOf(m.score) === 'A').length;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <StatTile label="Matches found" value={matches.length.toLocaleString()} icon="users" />
      <StatTile
        label="Best score"
        value={
          <span className="inline-flex items-center gap-2.5">
            {best}
            <TierBadge score={best} size="md" />
          </span>
        }
        icon="trophy"
      />
      <StatTile
        className="col-span-2 sm:col-span-1"
        label="S and A tier matches"
        value={(s + a).toLocaleString()}
        hint={
          <span className="tabular-nums text-content-muted">
            {s} S · {a} A
          </span>
        }
        icon="star"
        tone={s + a > 0 ? 'accent' : 'default'}
      />
    </div>
  );
}

function MatchesSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">Finding your matches…</span>
      <div aria-hidden className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className={`rounded border border-subtle bg-surface-raised px-4 py-3.5 ${i === 2 ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <Skeleton className="h-8 w-16" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-7 flex flex-col gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded border border-l-[3px] border-subtle bg-surface-raised p-3 sm:gap-4"
          >
            <Skeleton className="h-5 w-7" />
            <Skeleton className="h-16 w-12 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4" style={{ width: `${70 - i * 8}%` }} />
              <Skeleton className="h-2 w-16" />
            </div>
            <div className="hidden w-52 flex-col gap-2 sm:flex">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-1.5 w-full" rounded="full" />
            </div>
            <Skeleton className="h-10 w-10 shrink-0 sm:h-14 sm:w-14" rounded="full" />
          </div>
        ))}
      </div>
    </div>
  );
}
