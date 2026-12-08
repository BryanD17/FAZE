import type { Game } from '../../lib/types.ts';
import { GameSearch } from '../GameSearch.tsx';
import { Button, Card, CardHeader, GameTile } from '../ui/index.ts';

/**
 * A favourite game as GET and POST /profile/me/games return it. The API also
 * sends release year, genres, rank and goal, which this screen does not read,
 * so only the fields it uses are typed. `coverUrl` is always present, and
 * `null` for most of the catalogue.
 */
export type FavouriteGame = Game & { coverUrl: string | null };

export type FavouriteGamesProps = {
  id: string;
  games: FavouriteGame[];
  /** Ids of games being removed (their buttons show busy). */
  removing: number[];
  onRemove: (gameId: number) => void;
  onAdd: (game: Game) => void;
  error: string | null;
};

/** Rail card: favourite games (saved right away) plus the search to add more. */
export function FavouriteGames({
  id,
  games,
  removing,
  onRemove,
  onAdd,
  error,
}: FavouriteGamesProps) {
  return (
    <Card as="section" id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      <CardHeader
        title="Favourite games"
        titleId={`${id}-title`}
        icon="gamepad"
        description="Changes here are saved right away."
      />
      {games.length === 0 ? (
        <p className="mb-4 rounded-sm border border-dashed border-subtle px-3 py-3 text-sm text-content-muted">
          No games added yet. Search below to add the games you play; they count for half of every
          match score.
        </p>
      ) : (
        <ul className="-mx-1 mb-4 flex flex-col">
          {games.map((g) => (
            <li
              key={g.id}
              className="flex items-center gap-3 rounded-sm px-1 py-1.5 transition-colors hover:bg-surface-overlay"
            >
              <GameTile title={g.title} coverUrl={g.coverUrl} steamAppId={g.steamAppId} size="sm" />
              <span className="min-w-0 flex-1 break-words text-sm font-medium">{g.title}</span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove ${g.title}`}
                busy={removing.includes(g.id)}
                onClick={() => onRemove(g.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-subtle pt-4">
        <GameSearch
          onPick={onAdd}
          isPicked={(g) => games.some((mine) => mine.id === g.id)}
          error={error}
        />
      </div>
    </Card>
  );
}
