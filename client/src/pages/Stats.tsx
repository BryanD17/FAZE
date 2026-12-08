import { PopularGamesTable, type PopularGame } from '../components/stats/PopularGamesTable.tsx';
import {
  Badge,
  Card,
  CardHeader,
  ErrorNotice,
  PageHeader,
  Skeleton,
  StatTile,
  type IconName,
} from '../components/ui/index.ts';
import { useApi } from '../lib/useApi.ts';

type Summary = {
  totals: {
    users: number;
    games: number;
    groups: number;
    activeMembers: number;
    messages: number;
  };
  memberCountDrift: number;
  popularGames: PopularGame[];
};

const labels: { key: keyof Summary['totals']; label: string; icon: IconName }[] = [
  { key: 'users', label: 'Users', icon: 'user' },
  { key: 'games', label: 'Games', icon: 'gamepad' },
  { key: 'groups', label: 'Groups', icon: 'users' },
  { key: 'activeMembers', label: 'Active members', icon: 'shield' },
  { key: 'messages', label: 'Messages', icon: 'message' },
];

const TILE_GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5';

export function Stats() {
  const { data, error, reload } = useApi<Summary>('/reports/summary');

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 sm:px-6">
      <PageHeader
        icon="chart"
        title="Database stats"
        description="A live snapshot from the FAZE database."
      />

      {error ? (
        <ErrorNotice error={error} onRetry={reload} />
      ) : !data ? (
        <StatsSkeleton />
      ) : (
        <div className="flex flex-col gap-6">
          <div className={TILE_GRID}>
            {labels.map(({ key, label, icon }, i) => (
              <StatTile
                key={key}
                label={label}
                icon={icon}
                value={data.totals[key].toLocaleString()}
                className={i === labels.length - 1 ? 'col-span-2 sm:col-span-1' : undefined}
              />
            ))}
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <DataHealth drift={data.memberCountDrift} />
            <PopularGamesTable games={data.popularGames} />
          </div>
        </div>
      )}
    </main>
  );
}

function DataHealth({ drift }: { drift: number }) {
  const ok = drift === 0;
  return (
    <Card
      as="section"
      aria-labelledby="data-health-title"
      className="lg:col-start-2 lg:row-start-1"
    >
      <CardHeader
        title="Data health"
        titleId="data-health-title"
        icon="shield"
        actions={
          ok ? (
            <Badge tone="success" icon="check" size="md">
              In sync
            </Badge>
          ) : (
            <Badge tone="warn" icon="alert" size="md">
              Needs attention
            </Badge>
          )
        }
      />
      <div className="flex items-baseline gap-2">
        <span
          className={`text-3xl font-bold tabular-nums ${ok ? 'text-content-primary' : 'text-warn'}`}
        >
          {drift.toLocaleString()}
        </span>
        <span className="text-sm text-content-muted">Member count drift</span>
      </div>
      <p className="mt-2 text-sm text-content-muted">
        This compares each stored group member count with the real active membership rows.
      </p>
    </Card>
  );
}

function StatsSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Loading stats…</span>
      <div aria-hidden className={TILE_GRID}>
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className={`rounded border border-subtle bg-surface-raised px-4 py-3.5 ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <Skeleton className="h-8 w-16" />
            <Skeleton className="mt-2 h-3 w-20" />
          </div>
        ))}
      </div>
      <div aria-hidden className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded border border-subtle bg-surface-raised">
          <div className="p-5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="mt-2 h-3 w-64 max-w-full" />
          </div>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-t border-subtle px-4 py-2.5">
              <Skeleton className="h-4 w-5" />
              <Skeleton className="h-12 w-9" />
              <Skeleton className="h-4 flex-1" style={{ maxWidth: `${60 - i * 5}%` }} />
              <Skeleton className="ml-auto h-3 w-24" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))}
        </div>
        <div className="rounded border border-subtle bg-surface-raised p-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-8 w-12" />
          <Skeleton className="mt-3 h-3 w-full" />
        </div>
      </div>
    </div>
  );
}
