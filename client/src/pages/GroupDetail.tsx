import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { GROUP_MAX_MEMBERS, GROUP_MIN_MEMBERS } from '@faze/shared';

import { ChatBox } from '../components/ChatBox.tsx';
import {
  dangerButtonClass,
  inputOnRaisedClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/Field.tsx';
import { GameTile, memberCountLabel } from '../components/GroupCard.tsx';
import { ErrorNotice, Loading } from '../components/LoadState.tsx';
import { ProfileModal } from '../components/ProfileModal.tsx';
import { SessionsBox } from '../components/SessionsBox.tsx';
import { api, ApiError, messageOf } from '../lib/api.ts';
import { formatDate } from '../lib/format.ts';
import type { GroupDetail as GroupDetailData, LeaveResult, MatchCard } from '../lib/types.ts';
import { useApi } from '../lib/useApi.ts';
import { matchReason, ScoreBreakdown } from './Matches.tsx';

const MEMBER_OPTIONS = Array.from(
  { length: GROUP_MAX_MEMBERS - GROUP_MIN_MEMBERS + 1 },
  (_, i) => GROUP_MIN_MEMBERS + i,
);

function ConfirmBox({
  message,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  message: string;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-label={confirmLabel}
      className="flex flex-col gap-3 rounded-sm border border-danger/40 bg-surface-raised p-4"
    >
      <p className="text-sm">{message}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={dangerButtonClass} disabled={busy} onClick={onConfirm}>
          {busy ? 'Working…' : confirmLabel}
        </button>
        {/* Focus starts on the safe choice. */}
        <button
          type="button"
          autoFocus
          className={secondaryButtonClass}
          disabled={busy}
          onClick={onCancel}
        >
          Keep it
        </button>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-semibold">Group not found</h1>
      <p className="text-content-muted">
        It may have been closed after everyone left.{' '}
        <Link to="/groups" className="text-accent hover:text-accent-hover">
          Back to groups
        </Link>
      </p>
    </main>
  );
}

export function GroupDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: group, error, reload } = useApi<GroupDetailData>(`/groups/${id}`);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMaxMembers, setEditMaxMembers] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  // Leaving and closing cannot be undone, so each asks once before it acts.
  const [confirming, setConfirming] = useState<'leave' | 'close' | null>(null);
  const [joined, setJoined] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const joinedNotice = useRef<HTMLParagraphElement>(null);
  // The match the player clicked on, if they came from Matches: keeps the "why" in view.
  const match = (useLocation().state as { match?: MatchCard } | null)?.match;

  useEffect(() => {
    if (joined) joinedNotice.current?.focus();
  }, [joined]);

  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return <NotFound />;
  }
  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <ErrorNotice error={error} onRetry={reload} />
      </main>
    );
  }
  if (!group) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Loading label="Loading group…" />
      </main>
    );
  }

  const isMember = group.myRole !== null;
  const isOwner = group.myRole === 'owner';
  const isFull = group.openSlots === 0;

  async function act(action: 'join' | 'leave') {
    setBusy(true);
    setActionError(null);
    try {
      const { result } = await api<{ result: 'JOINED' | LeaveResult }>(`/groups/${id}/${action}`, {
        method: 'POST',
      });
      if (result === 'LEFT_GROUP_ARCHIVED') {
        navigate('/groups', { replace: true });
        return;
      }
      setJoined(result === 'JOINED');
      setConfirming(null);
    } catch (err) {
      setActionError(messageOf(err));
    } finally {
      setBusy(false);
    }
    reload();
  }

  function startEditing() {
    if (!group) return;
    setEditTitle(group.title);
    setEditDescription(group.description ?? '');
    setEditMaxMembers(String(group.maxMembers));
    setActionError(null);
    setEditing(true);
  }

  async function saveEdit() {
    setEditBusy(true);
    setActionError(null);
    try {
      await api(`/groups/${id}`, {
        method: 'PATCH',
        body: {
          title: editTitle,
          description: editDescription.trim() || null,
          maxMembers: Number(editMaxMembers),
        },
      });
      setEditing(false);
      reload();
    } catch (err) {
      setActionError(messageOf(err));
    } finally {
      setEditBusy(false);
    }
  }

  async function closeGroup() {
    setEditBusy(true);
    setActionError(null);
    try {
      await api(`/groups/${id}`, { method: 'PATCH', body: { close: true } });
      navigate('/groups', { replace: true });
    } catch (err) {
      setActionError(messageOf(err));
      setEditBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/groups" className="text-sm text-accent hover:text-accent-hover">
        ← All groups
      </Link>

      <div className="mt-4 flex gap-4">
        <GameTile
          title={group.gameTitle}
          steamAppId={group.gameSteamAppId}
          coverUrl={group.gameCoverUrl}
          size="h-20 w-20 text-3xl"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm text-content-muted">{group.gameTitle}</p>
          <h1 className="break-words text-2xl font-semibold sm:text-3xl">{group.title}</h1>
          <p className="text-sm text-content-muted">
            {group.regionName} · <span className="uppercase">{group.languageCode}</span> ·{' '}
            <span className="tabular-nums">{memberCountLabel(group)}</span> members
          </p>
        </div>
      </div>

      {match && match.groupId === group.groupId && !isMember && (
        <section
          aria-label="Why this group matches you"
          className="mt-6 rounded border border-subtle bg-surface-raised p-4"
        >
          <p className="text-sm">
            <span className="font-semibold tabular-nums text-accent">{match.score} / 100</span>
            <span className="text-content-muted"> · {matchReason(match)}</span>
          </p>
          <ScoreBreakdown match={match} />
        </section>
      )}

      {editing ? (
        <section className="mt-6 flex flex-col gap-3 rounded-sm border border-subtle bg-surface-raised p-4">
          <h2 className="text-lg font-semibold">Edit group</h2>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Title
            <input
              className={inputOnRaisedClass}
              value={editTitle}
              onChange={(event) => setEditTitle(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Description
            <textarea
              className={inputOnRaisedClass}
              rows={3}
              value={editDescription}
              onChange={(event) => setEditDescription(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Maximum members
            <select
              className={inputOnRaisedClass}
              value={editMaxMembers}
              onChange={(event) => setEditMaxMembers(event.target.value)}
            >
              {MEMBER_OPTIONS.filter((n) => n >= group.memberCount).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={primaryButtonClass}
              disabled={editBusy}
              onClick={() => void saveEdit()}
            >
              {editBusy ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              disabled={editBusy}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
          <div className="mt-2 border-t border-subtle pt-4">
            {confirming === 'close' ? (
              <ConfirmBox
                message={`Close this group for all ${group.memberCount} ${group.memberCount === 1 ? 'member' : 'members'}? It leaves the group list and cannot be reopened.`}
                confirmLabel="Close group"
                busy={editBusy}
                onConfirm={() => void closeGroup()}
                onCancel={() => setConfirming(null)}
              />
            ) : (
              <button
                type="button"
                className={dangerButtonClass}
                disabled={editBusy}
                onClick={() => setConfirming('close')}
              >
                Close group…
              </button>
            )}
          </div>
        </section>
      ) : (
        group.description && <p className="mt-6 whitespace-pre-line">{group.description}</p>
      )}

      {joined && isMember && !confirming && (
        <p
          ref={joinedNotice}
          tabIndex={-1}
          role="status"
          className="mt-6 rounded-sm border border-success/50 bg-surface-raised p-3 text-sm"
        >
          You're in. Plan a session and say hello in the chat below.
        </p>
      )}

      {confirming === 'leave' ? (
        <div className="mt-6">
          <ConfirmBox
            message={
              isOwner
                ? group.memberCount > 1
                  ? 'Leave this group? You own it, so ownership passes to another member.'
                  : 'Leave this group? You are the last member, so the group closes.'
                : 'Leave this group? You can join again later if a seat is free.'
            }
            confirmLabel="Leave group"
            busy={busy}
            onConfirm={() => void act('leave')}
            onCancel={() => setConfirming(null)}
          />
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          {isMember ? (
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => setConfirming('leave')}
            >
              Leave group…
            </button>
          ) : isFull ? (
            <p className="rounded-sm border border-subtle px-3 py-2 text-sm text-content-muted">
              This group is full.
            </p>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                className={primaryButtonClass}
                onClick={() => void act('join')}
              >
                {busy ? 'Joining…' : 'Join group'}
              </button>
              <p className="text-sm text-content-muted">Members can schedule sessions and chat.</p>
            </>
          )}
          {isOwner && !editing && (
            <button type="button" className={secondaryButtonClass} onClick={startEditing}>
              Edit group
            </button>
          )}
        </div>
      )}
      {actionError && <p className="mt-3 text-sm text-danger">{actionError}</p>}

      <section className="mt-10">
        <h2 className="mb-3 text-xl font-semibold">Members</h2>
        <ul className="flex flex-col gap-2">
          {group.members.map((member) => (
            <li
              key={member.userId}
              className="group relative flex cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-sm border border-subtle bg-surface-raised px-3 py-2 transition-colors duration-150 hover:bg-surface-overlay has-[:focus-visible]:bg-surface-overlay has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
            >
              <span className="min-w-0 break-words">
                <button
                  type="button"
                  onClick={() => setViewing(member.displayName)}
                  aria-haspopup="dialog"
                  className="min-h-8 text-left font-medium underline decoration-subtle underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-sm after:content-[''] group-hover:decoration-accent"
                >
                  {member.displayName}
                </button>
                {member.role !== 'member' && (
                  <span className="ml-2 text-sm text-content-muted">({member.role})</span>
                )}
              </span>
              <span className="text-sm text-content-muted">
                Joined <span className="tabular-nums">{formatDate(member.joinedAt)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {isMember && (
        <SessionsBox groupId={group.groupId} members={group.members} isOwner={isOwner} />
      )}
      {isMember && <ChatBox groupId={group.groupId} />}
      {viewing && <ProfileModal displayName={viewing} onClose={() => setViewing(null)} />}
    </main>
  );
}
