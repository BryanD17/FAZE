import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, messageOf } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';
import type { Message } from '../lib/types.ts';
import {
  Avatar,
  Button,
  Card,
  CardHeader,
  cx,
  EmptyState,
  ErrorNotice,
  Icon,
  Input,
  Skeleton,
} from './ui/index.ts';

const POLL_MS = 5000;
/** Within this many px of the bottom counts as "at the bottom". */
const NEAR_BOTTOM_PX = 80;
/** Consecutive messages from one sender within this gap share a header. */
const GROUP_GAP_MS = 10 * 60 * 1000;

function isMissingEndpoint(err: unknown) {
  return err instanceof ApiError && err.code === 'NOT_FOUND';
}

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dayFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

function shortTime(date: Date) {
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? timeFormat.format(date)
    : `${dayFormat.format(date)}, ${timeFormat.format(date)}`;
}

type MessageGroup = { key: number; displayName: string; messages: Message[] };

/** Groups consecutive messages by sender (a long pause starts a new group). */
function groupMessages(messages: Message[]): MessageGroup[] {
  const groups: MessageGroup[] = [];
  for (const m of messages) {
    const last = groups[groups.length - 1];
    const previous = last?.messages[last.messages.length - 1];
    if (
      last &&
      previous &&
      last.displayName === m.displayName &&
      new Date(m.createdAt).getTime() - new Date(previous.createdAt).getTime() < GROUP_GAP_MS
    ) {
      last.messages.push(m);
    } else {
      groups.push({ key: m.messageId, displayName: m.displayName, messages: [m] });
    }
  }
  return groups;
}

function ChatSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">Loading messages…</span>
      {[false, true, false].map((own, i) => (
        <div
          key={i}
          aria-hidden
          className={cx('flex items-end gap-2.5', own && 'flex-row-reverse')}
        >
          <Skeleton className="h-8 w-8 shrink-0" rounded="full" />
          <div className={cx('flex flex-col gap-1.5', own && 'items-end')}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9" rounded="md" style={{ width: `${180 + i * 40}px` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChatBox({ groupId }: { groupId: number }) {
  const { state } = useAuth();
  const myName = state.status === 'signedIn' ? state.user.displayName : null;
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const mounted = useRef(true);
  const latestRequest = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  // Whether the log was scrolled to (near) the bottom before the last update.
  const atBottom = useRef(true);
  const lastSeenId = useRef<number | null>(null);
  const forceScroll = useRef(false);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    const isStale = () => !mounted.current || request !== latestRequest.current;
    try {
      const reply = await api<{ messages: Message[] }>(`/groups/${groupId}/messages`);
      if (isStale()) return;
      setMessages([...reply.messages].reverse());
      setLoadError(null);
    } catch (err) {
      if (isStale()) return;
      if (isMissingEndpoint(err)) setUnavailable(true);
      else setLoadError(err);
    }
  }, [groupId]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (unavailable) return;
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [load, unavailable]);

  // Scroll to the newest message on first load, and when a new one arrives
  // while the reader was already at the bottom (or just sent one).
  useLayoutEffect(() => {
    const el = log.current;
    if (!el || !messages) return;
    const newest = messages.length ? messages[messages.length - 1]!.messageId : null;
    const firstLoad = lastSeenId.current === null;
    const changed = newest !== lastSeenId.current;
    lastSeenId.current = newest ?? -1;
    if (firstLoad || (changed && (atBottom.current || forceScroll.current))) {
      el.scrollTop = el.scrollHeight;
      atBottom.current = true;
    }
    forceScroll.current = false;
  }, [messages]);

  function onScroll() {
    const el = log.current;
    if (!el) return;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
  }

  async function onSend(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setSendError(null);
    try {
      await api(`/groups/${groupId}/messages`, { method: 'POST', body: { body } });
      setDraft('');
      forceScroll.current = true;
      await load();
    } catch (err) {
      if (isMissingEndpoint(err)) setUnavailable(true);
      else setSendError(messageOf(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <Card as="section" aria-labelledby={`chat-${groupId}`} padding="none">
      <CardHeader
        title="Chat"
        titleId={`chat-${groupId}`}
        icon="message"
        className="mb-0 border-b border-subtle px-4 py-3 sm:px-5"
      />
      {unavailable ? (
        <p className="px-4 py-6 text-content-muted sm:px-5">Chat is not available yet.</p>
      ) : (
        <>
          {loadError ? (
            <div className="px-4 pt-4 sm:px-5">
              <ErrorNotice error={loadError} onRetry={() => void load()} />
            </div>
          ) : null}
          <div
            ref={log}
            onScroll={onScroll}
            role="log"
            aria-labelledby={`chat-${groupId}`}
            tabIndex={0}
            className="m-3 flex max-h-[24rem] min-h-[14rem] flex-col overflow-y-auto overscroll-contain rounded border border-subtle bg-surface-sunken p-3 sm:m-4 sm:max-h-[28rem] sm:p-4"
          >
            {messages === null ? (
              loadError ? (
                <p className="m-auto text-sm text-content-muted">Messages could not be loaded.</p>
              ) : (
                <ChatSkeleton />
              )
            ) : messages.length === 0 ? (
              <EmptyState icon="message" bare className="m-auto">
                No messages yet. Say hello.
              </EmptyState>
            ) : (
              <ol className="mt-auto flex flex-col gap-4">
                {groupMessages(messages).map((g) => {
                  const own = myName !== null && g.displayName === myName;
                  const first = new Date(g.messages[0]!.createdAt);
                  return (
                    <li
                      key={g.key}
                      className={cx('flex items-start gap-2.5', own && 'flex-row-reverse')}
                    >
                      <Avatar name={g.displayName} size="sm" className="mt-0.5" />
                      <div
                        className={cx(
                          'flex min-w-0 max-w-[80%] flex-col gap-1',
                          own ? 'items-end' : 'items-start',
                        )}
                      >
                        <p
                          className={cx(
                            'flex max-w-full items-baseline gap-2 text-xs',
                            own && 'flex-row-reverse',
                          )}
                        >
                          <span className="min-w-0 truncate font-semibold text-content-primary">
                            {own ? 'You' : g.displayName}
                          </span>
                          <time
                            dateTime={first.toISOString()}
                            title={first.toLocaleString()}
                            className="tabular-nums text-content-faint"
                          >
                            {shortTime(first)}
                          </time>
                        </p>
                        {g.messages.map((m) => (
                          <p
                            key={m.messageId}
                            title={new Date(m.createdAt).toLocaleString()}
                            className={cx(
                              // overflow-wrap:anywhere (not break-words) so a long unbroken word also shrinks the flex item
                              'max-w-full whitespace-pre-line rounded-lg px-3 py-2 text-base [overflow-wrap:anywhere]',
                              own
                                ? 'rounded-tr-xs bg-accent-soft text-content-primary'
                                : 'rounded-tl-xs border border-subtle bg-surface-raised text-content-primary',
                            )}
                          >
                            {m.body}
                          </p>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          <form onSubmit={onSend} className="flex gap-2 px-3 pb-3 sm:px-4 sm:pb-4">
            <Input
              aria-label="Message"
              placeholder="Write a message"
              wrapperClassName="min-w-0 flex-1"
              className="min-w-0 flex-1"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button
              type="submit"
              variant="primary"
              leadingIcon="send"
              busy={sending}
              busyLabel="Sending…"
              disabled={draft.trim() === ''}
            >
              Send
            </Button>
          </form>
          {sendError ? (
            <p
              role="alert"
              className="flex items-start gap-1.5 px-3 pb-3 text-sm text-danger sm:px-4 sm:pb-4"
            >
              <Icon name="alert" size={14} className="mt-0.5" />
              <span>{sendError}</span>
            </p>
          ) : null}
        </>
      )}
    </Card>
  );
}
