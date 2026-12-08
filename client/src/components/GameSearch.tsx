import { useState, type KeyboardEvent } from 'react';
import { api, messageOf } from '../lib/api.ts';
import type { Game } from '../lib/types.ts';
import { Button, GameTile, Icon, Input, Skeleton } from './ui/index.ts';

const RESULT_LIMIT = 10;

/**
 * Game search box: searches on the button or Enter
 * (GET /games/search?q=&limit=10[&multiplayerOnly=true]) and lists results
 * with a pick button each. Used by Create group and the Profile page.
 */
export function GameSearch({
  onPick,
  isPicked,
  pickLabel = 'Add',
  pickedLabel = 'Added',
  multiplayerOnly = false,
  error,
}: {
  onPick: (game: Game) => void;
  isPicked: (game: Game) => boolean;
  pickLabel?: string;
  pickedLabel?: string;
  multiplayerOnly?: boolean;
  error?: string | null;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Game[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function search() {
    const q = query.trim();
    if (!q) return;
    setSearchError(null);
    setSearching(true);
    const params = new URLSearchParams({ q, limit: String(RESULT_LIMIT) });
    if (multiplayerOnly) params.set('multiplayerOnly', 'true');
    try {
      setResults((await api<{ data: Game[] }>(`/games/search?${params}`)).data);
    } catch (err) {
      setSearchError(messageOf(err));
    } finally {
      setSearching(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void search();
  }

  const shownError = searchError ?? error;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          aria-label="Search games"
          placeholder="Search games, e.g. Counter-Strike"
          leadingIcon="search"
          wrapperClassName="min-w-0 flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <Button variant="secondary" busy={searching} onClick={() => void search()}>
          Search
        </Button>
      </div>
      {shownError && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-danger">
          <Icon name="alert" size={14} className="mt-0.5" />
          <span>{shownError}</span>
        </p>
      )}
      <p role="status" className="sr-only">
        {searching
          ? 'Searching…'
          : results
            ? `${results.length} ${results.length === 1 ? 'game' : 'games'} found`
            : ''}
      </p>
      {searching ? (
        <div className="flex flex-col gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-sm border border-subtle bg-surface-sunken px-2.5 py-2"
            >
              <Skeleton className="h-12 w-9 shrink-0" rounded="xs" />
              <Skeleton className="h-3.5" style={{ width: `${55 - i * 10}%` }} />
            </div>
          ))}
        </div>
      ) : results && results.length === 0 ? (
        <p className="rounded-sm border border-dashed border-subtle px-3 py-3 text-sm text-content-muted">
          No games found.
        </p>
      ) : results && results.length > 0 ? (
        <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
          {results.map((g) => {
            const picked = isPicked(g);
            return (
              <li
                key={g.id}
                className="flex min-w-0 items-center gap-3 rounded-sm border border-subtle bg-surface-sunken px-2.5 py-2"
              >
                <GameTile
                  title={g.title}
                  coverUrl={g.coverUrl}
                  steamAppId={g.steamAppId}
                  size="sm"
                />
                <span className="min-w-0 flex-1 break-words text-base font-medium">{g.title}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  // aria-disabled (not disabled) so focus stays on the button after picking.
                  aria-disabled={picked || undefined}
                  leadingIcon={picked ? 'check' : 'plus'}
                  onClick={() => {
                    if (!picked) onPick(g);
                  }}
                >
                  {picked ? pickedLabel : pickLabel}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
