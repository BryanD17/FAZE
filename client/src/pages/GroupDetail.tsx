import { useCallback, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { GROUP_MAX_MEMBERS, GROUP_MIN_MEMBERS } from '@faze/shared';

import { ChatBox } from '../components/ChatBox.tsx';
import { ProfileModal } from '../components/profile/ProfileModal.tsx';
import { GroupStatusBadge } from '../components/GroupCard.tsx';
import { SessionsBox } from '../components/SessionsBox.tsx';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorNotice,
  Field,
  GameTile,
  Icon,
  Input,
  LinkButton,
  PageHeader,
  ScoreBreakdown,
  Select,
  Skeleton,
  SkeletonCard,
  SlotMeter,
  Textarea,
} from '../components/ui/index.ts';
import { api, ApiError, messageOf } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';
import { platformName } from '../lib/platforms.ts';
import type {
  GroupDetail as GroupDetailData,
  GroupMember,
  GroupRole,
  LeaveResult,
  MatchCard,
} from '../lib/types.ts';
import { useApi } from '../lib/useApi.ts';

const PAGE = 'mx-auto w-full max-w-content px-4 py-8 sm:px-6';
/** Edit-form fields that show a server validation error next to them. */
const EDIT_FIELDS = new Set(['title', 'description', 'maxMembers']);
const GROUPS_CRUMB = { label: 'Groups', to: '/groups' };

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function formatDate(value: string) {
  return dateFormat.format(new Date(value));
}

/** A stable list key, also for an older API that sends members without userId. */
function memberKey(member: GroupMember, index: number) {
  const id: number | undefined = member.userId;
  return id ?? `${member.displayName}-${index}`;
}

function NotFound() {
  return (
    <main className={PAGE}>
      <PageHeader
        icon="search"
        title="Group not found"
        breadcrumb={[GROUPS_CRUMB, { label: 'Not found' }]}
      />
      <EmptyState
        icon="users"
        action={
          <LinkButton to="/groups" variant="secondary" leadingIcon="arrow-left">
            Back to groups
          </LinkButton>
        }
      >
        It may have been closed after everyone left.
      </EmptyState>
    </main>
  );
}

function LoadingGroup() {
  return (
    <main className={PAGE}>
      <div role="status" aria-busy="true">
        <span className="sr-only">Loading group…</span>
        <div aria-hidden className="mb-6 rounded-lg border border-subtle bg-surface-raised p-5">
          <Skeleton className="mb-5 h-3 w-32" />
          <div className="flex gap-4">
            <Skeleton className="h-24 w-18 shrink-0" rounded="md" />
            <div className="flex flex-1 flex-col gap-2.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-7 w-3/5" />
              <div className="flex gap-1.5">
                <Skeleton className="h-6 w-20" rounded="xs" />
                <Skeleton className="h-6 w-10" rounded="xs" />
                <Skeleton className="h-6 w-14" rounded="xs" />
              </div>
            </div>
            <Skeleton className="hidden h-10 w-28 sm:block" />
          </div>
        </div>
      </div>
      <div aria-hidden className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <SkeletonCard lines={6} label="Loading chat…" className="min-h-[20rem]" />
        </div>
        <div className="flex flex-col gap-4">
          <SkeletonCard lines={3} label="Loading details…" />
          <SkeletonCard lines={4} label="Loading members…" />
        </div>
      </div>
    </main>
  );
}

function RoleBadge({ role }: { role: GroupRole }) {
  if (role === 'owner') {
    return (
      <Badge tone="warn" icon="crown">
        Owner
      </Badge>
    );
  }
  if (role === 'moderator') {
    return (
      <Badge tone="accent" icon="shield">
        Moderator
      </Badge>
    );
  }
  return null;
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <dt className="text-sm text-content-muted">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2 text-right text-sm">{children}</dd>
    </div>
  );
}

export function GroupDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { state } = useAuth();
  const { data: fresh, error, reload } = useApi<GroupDetailData>(`/groups/${id}`);
  // `reload` clears the data while it refetches. Keep showing the last group meanwhile, so
  // joining, leaving or editing updates the page in place instead of flashing a skeleton
  // (which would also unmount the chat and drop keyboard focus).
  const lastGroup = useRef<{ id: string; group: GroupDetailData } | null>(null);
  if (fresh) lastGroup.current = { id, group: fresh };
  const group = fresh ?? (lastGroup.current?.id === id ? lastGroup.current.group : null);
  const refreshing = fresh === null && group !== null;
  const [busy, setBusy] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMaxMembers, setEditMaxMembers] = useState('');
  // Set when the player opened this group from Matches: keeps the "why" in view.
  const fromMatch = useLocation().state as { match?: MatchCard; reason?: string } | null;
  // Shows "You're in." after a successful join, and moves focus to it.
  // Which group, so the message does not follow the player to another group page.
  const [joinedId, setJoinedId] = useState<number | null>(null);
  // Focus the message when it mounts (after the reload that follows a join).
  const focusOnMount = useCallback((el: HTMLDivElement | null) => el?.focus(), []);
  /** The member whose profile is open in the modal. */
  const [viewing, setViewing] = useState<string | null>(null);
  const [editError, setEditError] = useState<{ field: string | null; message: string } | null>(
    null,
  );
  const [closing, setClosing] = useState(false);
  const saveButton = useRef<HTMLButtonElement>(null);
  const editForm = useRef<HTMLFormElement>(null);
  const [closeError, setCloseError] = useState<string | null>(null);

  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return <NotFound />;
  }
  if (error) {
    return (
      <main className={PAGE}>
        <PageHeader icon="users" title="Group" breadcrumb={[GROUPS_CRUMB, { label: 'Group' }]} />
        <ErrorNotice error={error} onRetry={reload} />
      </main>
    );
  }
  if (!group) return <LoadingGroup />;

  const myUserId = state.status === 'signedIn' ? state.user.userId : null;
  const myName = state.status === 'signedIn' ? state.user.displayName : null;
  // An older API deployment sends members without userId; display names are unique.
  const isMe = (member: GroupMember) => {
    const id: number | undefined = member.userId;
    return id === undefined ? member.displayName === myName : id === myUserId;
  };
  const isMember = group.myRole !== null;
  const isOwner = group.myRole === 'owner';
  const isFull = group.openSlots === 0;
  const owner = group.members.find((m) => m.role === 'owner');
  const ownerName = owner?.displayName ?? group.ownerDisplayName;
  const match = fromMatch?.match?.groupId === group.groupId ? fromMatch.match : null;

  /** POST /groups/:id/join or /leave. Returns the error message, if any. */
  async function act(action: 'join' | 'leave'): Promise<string | null> {
    setBusy(true);
    try {
      const { result } = await api<{ result: 'JOINED' | LeaveResult }>(`/groups/${id}/${action}`, {
        method: 'POST',
      });
      if (result === 'LEFT_GROUP_ARCHIVED') {
        navigate('/groups', { replace: true });
        return null;
      }
    } catch (err) {
      setBusy(false);
      return messageOf(err);
    }
    setBusy(false);
    reload();
    return null;
  }

  async function join() {
    setJoinError(null);
    const message = await act('join');
    setJoinError(message);
    setJoinedId(message === null ? Number(id) : null);
  }

  async function confirmLeave() {
    setLeaveError(null);
    const message = await act('leave');
    if (message) setLeaveError(message);
    else setLeaving(false);
  }

  function startEditing() {
    if (!group) return;
    setEditTitle(group.title);
    setEditDescription(group.description ?? '');
    setEditMaxMembers(String(group.maxMembers));
    setEditError(null);
    setEditing(true);
  }

  async function saveEdit(event?: FormEvent) {
    event?.preventDefault();
    setEditBusy(true);
    setEditError(null);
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
      const field = err instanceof ApiError && err.field ? err.field : null;
      setEditError({
        field: field && EDIT_FIELDS.has(field) ? field : null,
        message: messageOf(err),
      });
      // The disabled buttons dropped focus; give it to the failing field, or back
      // to the Save button, so Escape and Tab keep working.
      requestAnimationFrame(() => {
        const invalid = editForm.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        (invalid ?? saveButton.current)?.focus();
      });
    } finally {
      setEditBusy(false);
    }
  }

  async function closeGroup() {
    setEditBusy(true);
    setCloseError(null);
    try {
      await api(`/groups/${id}`, { method: 'PATCH', body: { close: true } });
      navigate('/groups', { replace: true });
    } catch (err) {
      setCloseError(messageOf(err));
      setEditBusy(false);
    }
  }

  /** The header's Join button is the page's primary action; the one in the join card is quieter. */
  const joinButton = (variant: 'primary' | 'secondary') => (
    <Button
      variant={variant}
      leadingIcon={isFull ? undefined : 'plus'}
      busy={busy || refreshing}
      busyLabel="Joining…"
      disabled={isFull}
      onClick={() => void join()}
    >
      {isFull ? 'Group full' : 'Join group'}
    </Button>
  );

  const actions = (
    <>
      {isOwner ? (
        <Button variant="secondary" leadingIcon="edit" disabled={refreshing} onClick={startEditing}>
          Edit group
        </Button>
      ) : null}
      {isMember ? (
        <Button
          variant="secondary"
          leadingIcon="logout"
          disabled={busy || refreshing}
          onClick={() => {
            setLeaveError(null);
            setLeaving(true);
          }}
        >
          Leave group
        </Button>
      ) : (
        joinButton('primary')
      )}
    </>
  );

  const about = (
    <Card as="section" aria-labelledby="about-heading" className="order-1">
      <CardHeader title="About" titleId="about-heading" icon="info" className="mb-3" />
      {group.description ? (
        <p className="whitespace-pre-line break-words text-content-primary">{group.description}</p>
      ) : (
        <p className="text-content-muted">No description yet.</p>
      )}
      <dl className="mt-4 divide-y divide-subtle border-t border-subtle">
        <Meta label="Owner">
          <Avatar name={ownerName} size="xs" />
          <span className="truncate">{ownerName}</span>
        </Meta>
        <Meta label="Created">
          <time dateTime={group.createdAt} className="tabular-nums">
            {formatDate(group.createdAt)}
          </time>
        </Meta>
        <Meta label="Region">
          <span className="truncate">{group.regionName}</span>
        </Meta>
      </dl>
    </Card>
  );

  const membersCard = (
    <Card as="section" aria-labelledby="members-heading" className="order-3">
      <CardHeader
        title="Members"
        titleId="members-heading"
        icon="users"
        className="mb-3"
        actions={
          <span className="text-sm tabular-nums text-content-muted">
            {group.memberCount} / {group.maxMembers}
          </span>
        }
      />
      <ul className="flex flex-col divide-y divide-subtle">
        {group.members.map((member, index) => (
          <li
            key={memberKey(member, index)}
            className="relative -mx-2 flex items-center gap-3 rounded px-2 py-2.5 hover:bg-surface-overlay has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
          >
            <Avatar name={member.displayName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="flex min-w-0 items-center gap-2">
                {/* The ::after stretches the button over the whole row, so the row is one click target. */}
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setViewing(member.displayName)}
                  className="truncate text-left font-medium after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                >
                  {member.displayName}
                </button>
                {isMe(member) ? (
                  <span className="shrink-0 text-xs text-content-muted">(you)</span>
                ) : null}
              </p>
              <p className="text-xs text-content-muted">
                Joined{' '}
                <time dateTime={member.joinedAt} className="tabular-nums">
                  {formatDate(member.joinedAt)}
                </time>
              </p>
            </div>
            <RoleBadge role={member.role} />
          </li>
        ))}
      </ul>
      {viewing ? <ProfileModal displayName={viewing} onClose={() => setViewing(null)} /> : null}
    </Card>
  );

  return (
    <main className={PAGE}>
      <div className="mb-6 rounded-lg border border-subtle bg-surface-raised bg-gradient-to-br from-accent-soft via-transparent to-transparent p-4 sm:p-6">
        <PageHeader
          className="!mb-0"
          breadcrumb={[GROUPS_CRUMB, { label: group.title }]}
          leading={
            <>
              <GameTile
                title={group.gameTitle}
                coverUrl={group.gameCoverUrl}
                steamAppId={group.gameSteamAppId}
                size="md"
                className="sm:hidden"
              />
              <GameTile
                title={group.gameTitle}
                coverUrl={group.gameCoverUrl}
                steamAppId={group.gameSteamAppId}
                size="lg"
                className="hidden sm:flex"
              />
            </>
          }
          title={group.title}
          description={group.gameTitle}
          actions={actions}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge size="md" icon="globe" className="text-content-primary">
              {group.regionName}
            </Badge>
            <Badge size="md" icon="message" className="text-content-primary">
              <span className="sr-only">Language: </span>
              <span className="uppercase">{group.languageCode}</span>
            </Badge>
            {group.platforms.map((platform) => (
              <Badge key={platform} size="md" icon="monitor">
                {platformName(platform)}
              </Badge>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2">
              <SlotMeter
                memberCount={group.memberCount}
                maxMembers={group.maxMembers}
                size="md"
                hideText
              />
              <span aria-hidden className="text-sm tabular-nums text-content-muted">
                {group.memberCount} / {group.maxMembers} members
              </span>
            </span>
            <GroupStatusBadge openSlots={group.openSlots} size="md" />
          </div>
        </PageHeader>
        {joinError ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-1.5 text-sm text-danger sm:justify-end"
          >
            <Icon name="alert" size={14} className="mt-0.5" />
            <span>{joinError}</span>
          </p>
        ) : null}
      </div>

      {joinedId === group.groupId && isMember ? (
        <div
          ref={focusOnMount}
          role="status"
          tabIndex={-1}
          className="mb-4 flex items-start gap-3 rounded border border-success/40 bg-success/10 px-4 py-3 focus:outline-none"
        >
          <Icon name="check" size={18} className="mt-0.5 shrink-0 text-success" />
          <p className="text-sm">
            <span className="font-semibold">You're in.</span>{' '}
            <span className="text-content-muted">
              Say hello in the chat below, then pick a time in Sessions.
            </span>
          </p>
        </div>
      ) : null}

      {match && !isMember ? (
        <section
          aria-label="Why this group matches you"
          className="mb-4 rounded border border-subtle bg-surface-raised px-4 py-3"
        >
          <p className="text-sm">
            <span className="font-semibold tabular-nums text-accent">{match.score} / 100</span>
            {fromMatch?.reason ? (
              <span className="text-content-muted"> · {fromMatch.reason}</span>
            ) : null}
          </p>
          <ScoreBreakdown match={match} className="mt-2 max-w-md" />
        </section>
      ) : null}

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-3 lg:items-start">
        <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-none lg:col-span-2">
          {isMember ? (
            <>
              <ChatBox groupId={group.groupId} />
              <SessionsBox groupId={group.groupId} members={group.members} isOwner={isOwner} />
            </>
          ) : (
            <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-subtle bg-surface-overlay text-accent">
                <Icon name="message" size={20} />
              </span>
              <h2 className="text-lg font-semibold">Join to chat and schedule sessions</h2>
              <p className="max-w-md text-content-muted">
                {isFull
                  ? 'This group is full right now. Check back when a slot opens.'
                  : 'Members can talk in the group chat, plan play sessions and rate teammates.'}
              </p>
              <div className="mt-1">{joinButton('secondary')}</div>
              {joinError ? (
                // Same message as in the header (which announces it); repeated here so it
                // is visible next to the button that was pressed on phones.
                <p className="flex items-start gap-1.5 text-sm text-danger">
                  <Icon name="alert" size={14} className="mt-0.5" />
                  <span>{joinError}</span>
                </p>
              ) : null}
            </Card>
          )}
        </div>
        <div className="contents lg:sticky lg:top-20 lg:flex lg:flex-col lg:gap-4">
          {about}
          {membersCard}
        </div>
      </div>

      <Dialog
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit group"
        description="Change the title, description or size of the group."
        dismissible={!editBusy}
        footer={
          <>
            <Button
              variant="danger"
              leadingIcon="trash"
              disabled={editBusy}
              className="sm:mr-auto"
              onClick={() => {
                setCloseError(null);
                setClosing(true);
              }}
            >
              Close group
            </Button>
            <Button variant="ghost" disabled={editBusy} onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button
              ref={saveButton}
              type="submit"
              form="edit-group-form"
              variant="primary"
              busy={editBusy && !closing}
              busyLabel="Saving…"
              disabled={editBusy}
            >
              Save changes
            </Button>
          </>
        }
      >
        <form
          ref={editForm}
          id="edit-group-form"
          noValidate
          onSubmit={(e) => void saveEdit(e)}
          className="flex flex-col gap-4"
        >
          <Field label="Title" error={editError?.field === 'title' ? editError.message : undefined}>
            {(p) => (
              <Input {...p} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            )}
          </Field>
          <Field
            label="Description"
            error={editError?.field === 'description' ? editError.message : undefined}
          >
            {(p) => (
              <Textarea
                {...p}
                rows={4}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            )}
          </Field>
          <Field
            label="Maximum members"
            hint={`From ${Math.max(GROUP_MIN_MEMBERS, group.memberCount)} (the members already in) to ${GROUP_MAX_MEMBERS}.`}
            error={editError?.field === 'maxMembers' ? editError.message : undefined}
          >
            {(p) => (
              <Select
                {...p}
                wrapperClassName="sm:max-w-[8rem]"
                className="tabular-nums"
                value={editMaxMembers}
                onChange={(e) => setEditMaxMembers(e.target.value)}
              >
                {Array.from({ length: GROUP_MAX_MEMBERS }, (_, i) => i + 1)
                  .filter((n) => n >= Math.max(GROUP_MIN_MEMBERS, group.memberCount))
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
              </Select>
            )}
          </Field>
          {editError && !editError.field ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-sm border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-content-primary"
            >
              <Icon name="alert" size={16} className="mt-px text-danger" />
              <span>{editError.message}</span>
            </p>
          ) : null}
        </form>
      </Dialog>

      <ConfirmDialog
        open={closing}
        onClose={() => setClosing(false)}
        onConfirm={closeGroup}
        title="Close this group?"
        confirmLabel="Close group"
        busyLabel="Closing…"
        error={closeError}
      >
        Closing archives the group for everyone. Members lose the chat and sessions, and the group
        no longer shows up in Groups or Matches. This cannot be undone.
      </ConfirmDialog>

      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        onConfirm={confirmLeave}
        title="Leave this group?"
        confirmLabel="Leave group"
        busyLabel="Leaving…"
        error={leaveError}
      >
        {isOwner
          ? 'You are the owner. Leaving hands the group to another member, or archives it if you are the last one.'
          : 'You will lose access to the chat and sessions. You can join again later if a slot is free.'}
      </ConfirmDialog>
    </main>
  );
}
