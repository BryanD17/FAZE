import { useState, type KeyboardEvent } from 'react';
import { api, messageOf } from '../lib/api.ts';
import type { Game } from '../lib/types.ts';
import { inputClass, secondaryButtonClass } from './Field.tsx';
import { GameTile } from './GroupCard.tsx';

const RESULT_LIMIT = 10;

export function GameSearch({
  onPick,
  isPicked,
  pickLabel = 'Add',
  pickedLabel = 'Added',
  multiplayerOnly = false,
  error,
  fieldClass = inputClass,
}: {
  onPick: (game: Game) => void;
  isPicked: (game: Game) => boolean;
  pickLabel?: string;
  pickedLabel?: string;
  multiplayerOnly?: boolean;
  error?: string | null;
  /** The search box's own colour; inside a raised panel pass the darker field style. */
  fieldClass?: string;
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
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <input
          aria-label="Search games"
          placeholder="Search games, e.g. Counter-Strike"
          className={fieldClass}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className={`${secondaryButtonClass} shrink-0`}
          disabled={searching}
          onClick={() => void search()}
        >
          {searching ? 'Searching…' : 'Search'}
        </button>
      </div>
      <p role="status" className="sr-only">
        {results ? `${results.length} ${results.length === 1 ? 'game' : 'games'} found` : ''}
      </p>
      {shownError && <p className="text-sm text-danger">{shownError}</p>}
      {results && results.length === 0 && (
        <p className="text-sm text-content-muted">
          No games found. Try a shorter name, like “Apex” or “Helldivers”.
        </p>
      )}
      {results && results.length > 0 && (
        <ul className="flex flex-col gap-2">
          {results.map((g) => {
            const picked = isPicked(g);
            return (
              <li key={g.id} className="flex items-center justify-between gap-3 px-3 py-1">
                <span className="flex min-w-0 items-center gap-3">
                  <GameTile
                    title={g.title}
                    steamAppId={g.steamAppId}
                    coverUrl={g.coverUrl}
                    size="h-10 w-10 text-lg"
                  />
                  <span className="min-w-0 break-words">{g.title}</span>
                </span>
                <button
                  type="button"
                  disabled={picked}
                  className={secondaryButtonClass}
                  onClick={() => onPick(g)}
                >
                  {picked ? pickedLabel : pickLabel}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
