import { Card, CardHeader, cx, EmptyState, GameTile } from '../ui/index.ts';

export type PopularGame = {
  gameId: number;
  title: string;
  activeGroups: number;
  searchingUsers: number;
};

/** A number with an inline bar scaled to the column's largest value. */
function BarCell({ value, max, bar }: { value: number; max: number; bar: string }) {
  const pct = max > 0 ? Math.max(value > 0 ? 4 : 0, (value / max) * 100) : 0;
  return (
    <td className="px-2 py-2 sm:px-4">
      <div className="flex items-center justify-end gap-3">
        <div
          aria-hidden
          className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-surface-overlay sm:block md:w-28"
        >
          <div className={cx('h-full rounded-full', bar)} style={{ width: `${pct}%` }} />
        </div>
        <span className="min-w-[1.5rem] text-right font-semibold tabular-nums">
          {value.toLocaleString()}
        </span>
      </div>
    </td>
  );
}

/** "Popular games" card: a ranked table with inline bars. */
export function PopularGamesTable({ games }: { games: PopularGame[] }) {
  const maxGroups = Math.max(0, ...games.map((g) => g.activeGroups));
  const maxSearching = Math.max(0, ...games.map((g) => g.searchingUsers));

  return (
    <Card
      as="section"
      padding="none"
      aria-labelledby="popular-games-title"
      className="overflow-hidden lg:col-start-1 lg:row-start-1"
    >
      <div className="px-4 pt-4 sm:px-5 sm:pt-5">
        <CardHeader
          title="Popular games"
          titleId="popular-games-title"
          icon="trophy"
          description="Games with the most open groups and players looking for one."
        />
      </div>
      {games.length === 0 ? (
        <EmptyState icon="gamepad" bare>
          No games have open groups or searching players yet.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto border-t border-subtle">
          <table className="w-full min-w-[18rem] text-left text-sm">
            <thead className="bg-surface-sunken/60 text-xs uppercase tracking-wide text-content-muted">
              <tr>
                <th scope="col" className="w-8 px-2 py-2 text-center sm:w-12 font-medium sm:px-4">
                  #
                </th>
                <th scope="col" className="px-2 py-2 font-medium sm:px-4">
                  Game
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium sm:px-4">
                  Active groups
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium sm:px-4">
                  Searching users
                </th>
              </tr>
            </thead>
            <tbody>
              {games.map((game, i) => (
                <tr
                  key={game.gameId}
                  className="border-t border-subtle transition-colors hover:bg-surface-overlay"
                >
                  <td
                    className={cx(
                      'px-2 py-2.5 text-center font-bold tabular-nums sm:px-4',
                      i < 3 ? 'text-content-primary' : 'text-content-muted',
                    )}
                  >
                    {i + 1}
                  </td>
                  <td className="px-2 py-2 sm:px-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <GameTile title={game.title} size="sm" className="hidden sm:flex" />
                      <span
                        className="line-clamp-2 font-medium [overflow-wrap:anywhere]"
                        title={game.title}
                      >
                        {game.title}
                      </span>
                    </div>
                  </td>
                  <BarCell value={game.activeGroups} max={maxGroups} bar="bg-accent" />
                  <BarCell value={game.searchingUsers} max={maxSearching} bar="bg-content-muted" />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
