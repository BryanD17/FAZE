import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

import { api, ApiError, messageOf } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';
import type { GroupMember, PlaySession } from '../lib/types.ts';
import { useApi } from '../lib/useApi.ts';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  cx,
  EmptyState,
  ErrorNotice,
  Icon,
  Input,
  SkeletonRows,
  type BadgeTone,
} from './ui/index.ts';

const STATE_TONE: Record<PlaySession['state'], BadgeTone> = {
  scheduled: 'accent',
  played: 'success',
  cancelled: 'neutral',
};

const STATE_LABEL: Record<PlaySession['state'], string> = {
  scheduled: 'Scheduled',
  played: 'Played',
  cancelled: 'Cancelled',
};

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

const SCORES = [1, 2, 3, 4, 5] as const;

/**
 * 1–5 star rating as a radio group: arrow keys move and select, Home / End
 * jump, only the selected star is in the tab order.
 */
function StarRating({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (score: number) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function select(score: number) {
    const next = Math.min(5, Math.max(1, score));
    onChange(next);
    refs.current[next - 1]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, number> = {
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      Home: 1,
      End: 5,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onKeyDown={disabled ? undefined : onKeyDown}
      className="flex items-center"
    >
      {SCORES.map((score) => {
        const on = score <= value;
        return (
          <button
            key={score}
            ref={(el) => {
              refs.current[score - 1] = el;
            }}
            type="button"
            role="radio"
            aria-checked={score === value}
            aria-label={score === 1 ? '1 star' : `${score} stars`}
            tabIndex={score === value ? 0 : -1}
            disabled={disabled}
            onClick={() => select(score)}
            className={cx(
              'flex h-10 w-8 items-center justify-center rounded-xs transition-colors sm:h-8 sm:w-7',
              'hover:bg-surface-overlay disabled:cursor-not-allowed disabled:opacity-55',
              on ? 'text-tier-s' : 'text-content-faint',
            )}
          >
            <Icon name={on ? 'star-filled' : 'star'} size={18} />
          </button>
        );
      })}
      <span aria-hidden className="ml-1.5 w-8 text-sm tabular-nums text-content-muted">
        {value} / 5
      </span>
    </div>
  );
}

function InlineError({ children }: { children: string }) {
  return (
    <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-danger">
      <Icon name="alert" size={14} className="mt-0.5" />
      <span>{children}</span>
    </p>
  );
}

export function SessionsBox({
  groupId,
  members,
  isOwner,
}: {
  groupId: number;
  members: GroupMember[];
  isOwner: boolean;
}) {
  const { state } = useAuth();
  const sessions = useApi<{ sessions: PlaySession[] }>(`/groups/${groupId}/sessions`);
  const [startsAt, setStartsAt] = useState('');
  // Which request is running ('schedule', 'played:<id>', 'rate:<session>:<user>').
  const [pending, setPending] = useState<string | null>(null);
  // The last error and the action it belongs to, so it shows next to it.
  const [error, setError] = useState<{ at: string; message: string } | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [rated, setRated] = useState<Set<string>>(() => new Set());

  const busy = pending !== null;
  const myUserId = state.status === 'signedIn' ? state.user.userId : null;
  const teammates = members.filter((member) => member.userId !== myUserId);

  function errorFor(at: string) {
    return error && error.at === at ? <InlineError>{error.message}</InlineError> : null;
  }

  async function schedule(event: FormEvent) {
    event.preventDefault();
    if (!startsAt) return;

    const date = new Date(startsAt);
    if (Number.isNaN(date.getTime())) {
      setError({ at: 'schedule', message: 'Choose a valid date and time.' });
      return;
    }

    setPending('schedule');
    setError(null);
    try {
      await api(`/groups/${groupId}/sessions`, {
        method: 'POST',
        body: { startsAt: date.toISOString() },
      });
      setStartsAt('');
      sessions.reload();
    } catch (err) {
      setError({ at: 'schedule', message: messageOf(err) });
    } finally {
      setPending(null);
    }
  }

  async function markPlayed(sessionId: number) {
    const at = `played:${sessionId}`;
    setPending(at);
    setError(null);
    try {
      await api(`/sessions/${sessionId}/played`, { method: 'POST' });
      sessions.reload();
    } catch (err) {
      setError({ at: `session:${sessionId}`, message: messageOf(err) });
    } finally {
      setPending(null);
    }
  }

  async function rate(sessionId: number, rateeUserId: number) {
    const key = `${sessionId}:${rateeUserId}`;
    setPending(`rate:${key}`);
    setError(null);
    try {
      await api(`/sessions/${sessionId}/ratings`, {
        method: 'POST',
        body: { rateeUserId, score: scores[key] ?? 5 },
      });
      setRated((current) => new Set(current).add(key));
    } catch (err) {
      setError({ at: `rate:${key}`, message: messageOf(err) });
    } finally {
      setPending(null);
    }
  }

  // An API without the sessions endpoints (an older deployment) answers 404:
  // say so quietly, the same way the chat does, instead of showing an error.
  const unavailable = sessions.error instanceof ApiError && sessions.error.status === 404;

  return (
    <Card as="section" aria-labelledby={`sessions-${groupId}`} padding="none">
      <CardHeader
        title="Sessions"
        titleId={`sessions-${groupId}`}
        icon="calendar"
        description="Plan when the group plays. After a session, rate your teammates."
        className="mb-0 border-b border-subtle px-4 py-3 sm:px-5"
      />

      {unavailable ? (
        <p className="px-4 py-6 text-content-muted sm:px-5">Sessions are not available yet.</p>
      ) : (
        <div className="p-4 sm:p-5">
          <form onSubmit={schedule} className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Session date and time"
              type="datetime-local"
              className="tabular-nums [color-scheme:dark] sm:max-w-xs"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
            />
            <Button
              type="submit"
              variant="secondary"
              leadingIcon="plus"
              busy={pending === 'schedule'}
              busyLabel="Scheduling…"
              disabled={busy || !startsAt}
            >
              Schedule
            </Button>
          </form>
          {errorFor('schedule')}

          <div className="mt-4">
            {sessions.error ? (
              <ErrorNotice error={sessions.error} onRetry={sessions.reload} />
            ) : !sessions.data ? (
              <SkeletonRows rows={2} withTile={false} label="Loading sessions…" />
            ) : sessions.data.sessions.length === 0 ? (
              <EmptyState icon="calendar">
                No sessions scheduled yet. Pick a date and time above to plan the first one.
              </EmptyState>
            ) : (
              <ul className="flex flex-col gap-2">
                {sessions.data.sessions.map((session) => {
                  const date = new Date(session.startsAt);
                  const showRatings = session.state === 'played' && teammates.length > 0;
                  return (
                    <li
                      key={session.sessionId}
                      className="rounded border border-subtle bg-surface-sunken"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
                        <span
                          aria-hidden
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-subtle bg-surface-raised text-content-muted"
                        >
                          <Icon name="calendar" size={16} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium tabular-nums">
                            <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>
                          </p>
                          <p className="text-sm tabular-nums text-content-muted">
                            {timeFormat.format(date)}
                          </p>
                        </div>
                        <Badge tone={STATE_TONE[session.state]}>{STATE_LABEL[session.state]}</Badge>
                        {isOwner && session.state === 'scheduled' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            leadingIcon="check"
                            busy={pending === `played:${session.sessionId}`}
                            disabled={busy}
                            onClick={() => void markPlayed(session.sessionId)}
                          >
                            Mark played
                          </Button>
                        )}
                      </div>

                      {showRatings && (
                        <div className="border-t border-subtle px-3 py-3">
                          <p className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                            <Icon name="star" size={14} className="text-content-muted" />
                            Rate teammates
                          </p>
                          <ul className="flex flex-col divide-y divide-subtle">
                            {teammates.map((member) => {
                              const key = `${session.sessionId}:${member.userId}`;
                              return (
                                <li
                                  key={member.userId}
                                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5"
                                >
                                  <span className="flex min-w-0 flex-1 basis-32 items-center gap-2 text-sm">
                                    <Avatar name={member.displayName} size="xs" />
                                    <span className="truncate">{member.displayName}</span>
                                  </span>
                                  {rated.has(key) ? (
                                    <span className="flex min-h-10 items-center gap-1.5 text-sm text-success sm:min-h-8">
                                      <Icon name="check" size={14} />
                                      Rated
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-2">
                                      <StarRating
                                        label={`Rating for ${member.displayName}`}
                                        value={scores[key] ?? 5}
                                        onChange={(score) =>
                                          setScores((current) => ({ ...current, [key]: score }))
                                        }
                                      />
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        busy={pending === `rate:${key}`}
                                        disabled={busy}
                                        onClick={() => void rate(session.sessionId, member.userId)}
                                      >
                                        Rate
                                      </Button>
                                    </span>
                                  )}
                                  {error && error.at === `rate:${key}` ? (
                                    <div className="basis-full">
                                      <InlineError>{error.message}</InlineError>
                                    </div>
                                  ) : null}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                      {error && error.at === `session:${session.sessionId}` ? (
                        <div className="px-3 pb-3">
                          <InlineError>{error.message}</InlineError>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
