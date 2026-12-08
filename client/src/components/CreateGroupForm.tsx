import { useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { createGroupSchema, GROUP_MAX_MEMBERS, GROUP_MIN_MEMBERS } from '@faze/shared';
import { api, ApiError, messageOf } from '../lib/api.ts';
import { toggle } from '../lib/list.ts';
import type { Game, GroupDetail, Lookups } from '../lib/types.ts';
import { fieldErrors } from '../lib/form.ts';
import { GameSearch } from './GameSearch.tsx';
import {
  Button,
  Chip,
  Dialog,
  Field,
  GameTile,
  Icon,
  Input,
  Select,
  Textarea,
} from './ui/index.ts';

const MEMBER_OPTIONS = Array.from(
  { length: GROUP_MAX_MEMBERS - GROUP_MIN_MEMBERS + 1 },
  (_, i) => GROUP_MIN_MEMBERS + i,
);

type Form = {
  game: Game | null;
  title: string;
  description: string;
  regionId: string;
  languageId: string;
  maxMembers: string;
  platformIds: number[];
};

const EMPTY_FORM: Form = {
  game: null,
  title: '',
  description: '',
  regionId: '',
  languageId: '',
  maxMembers: '5',
  platformIds: [],
};

/** Fields that have an error slot in the form; any other server error goes to the banner. */
const FIELDS = new Set([
  'gameId',
  'title',
  'description',
  'regionId',
  'languageId',
  'maxMembers',
  'platformIds',
]);

function idOrUndefined(value: string) {
  return value === '' ? undefined : Number(value);
}

function InlineError({ id, children }: { id?: string; children: string }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm text-danger">
      <Icon name="alert" size={14} className="mt-0.5" />
      <span>{children}</span>
    </p>
  );
}

/**
 * "Create group" dialog. Mount it to open it; `onCancel` closes it. On
 * success it navigates to the new group.
 */
export function CreateGroupForm({ lookups, onCancel }: { lookups: Lookups; onCancel: () => void }) {
  const navigate = useNavigate();
  const formId = useId();
  const gameErrorId = useId();
  const platformErrorId = useId();
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitButton = useRef<HTMLButtonElement>(null);
  const formElement = useRef<HTMLFormElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);

  /** Updates fields and drops the errors shown for them (they no longer apply). */
  function change(patch: Partial<Form>) {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((current) => {
      const stale = Object.keys(patch).map((key) => (key === 'game' ? 'gameId' : key));
      if (!stale.some((key) => key in current)) return current;
      return Object.fromEntries(Object.entries(current).filter(([key]) => !stale.includes(key)));
    });
  }

  /** Focuses an element that the next render creates (the control that held focus is gone). */
  function focusSoon(find: () => HTMLElement | null | undefined) {
    requestAnimationFrame(() => find()?.focus());
  }

  /** Moves focus to the first field with an error (the game search for a missing game). */
  function focusFirstError(gameMissing: boolean) {
    requestAnimationFrame(() => {
      const root = formElement.current;
      if (!root) return;
      const target = gameMissing
        ? root.querySelector<HTMLElement>('input')
        : root.querySelector<HTMLElement>('[aria-invalid="true"]');
      target?.focus();
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const parsed = createGroupSchema.safeParse({
      gameId: form.game?.id,
      title: form.title,
      description: form.description.trim() === '' ? null : form.description,
      regionId: idOrUndefined(form.regionId),
      languageId: idOrUndefined(form.languageId),
      maxMembers: Number(form.maxMembers),
      platformIds: form.platformIds,
    });
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      focusFirstError('gameId' in found);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const group = await api<GroupDetail>('/groups', { method: 'POST', body: parsed.data });
      navigate(`/groups/${group.groupId}`);
    } catch (err) {
      const field =
        err instanceof ApiError && err.field && FIELDS.has(err.field) ? err.field : null;
      if (field) setErrors({ [field]: messageOf(err) });
      else setFormError(messageOf(err));
      setSubmitting(false);
      // The disabled submit button dropped focus; give it to the failing field,
      // or back to the button, so Escape and Tab keep working.
      if (field) focusFirstError(field === 'gameId');
      else requestAnimationFrame(() => submitButton.current?.focus());
    }
  }

  return (
    <Dialog
      open
      onClose={onCancel}
      size="lg"
      title="Create a group"
      description="Pick a game, describe the squad you want and who can join."
      dismissible={!submitting}
      footer={
        <>
          <Button variant="ghost" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            ref={submitButton}
            type="submit"
            form={formId}
            variant="primary"
            busy={submitting}
            busyLabel="Creating…"
          >
            Create group
          </Button>
        </>
      }
    >
      <form
        ref={formElement}
        id={formId}
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <fieldset
          className="flex min-w-0 flex-col gap-1.5"
          aria-describedby={errors.gameId ? gameErrorId : undefined}
        >
          <legend className="mb-1.5 text-sm font-medium text-content-primary">Game</legend>
          {form.game ? (
            <div className="flex min-w-0 items-center gap-3 rounded-sm border border-strong bg-surface-sunken px-2.5 py-2">
              <GameTile
                title={form.game.title}
                coverUrl={form.game.coverUrl}
                steamAppId={form.game.steamAppId}
                size="sm"
              />
              <span className="min-w-0 flex-1 break-words font-medium">{form.game.title}</span>
              <Button
                ref={changeButton}
                size="sm"
                variant="secondary"
                onClick={() => {
                  change({ game: null });
                  focusSoon(() => formElement.current?.querySelector('input'));
                }}
              >
                Change
              </Button>
            </div>
          ) : (
            <GameSearch
              multiplayerOnly
              pickLabel="Choose"
              onPick={(game) => {
                change({ game });
                focusSoon(() => changeButton.current);
              }}
              isPicked={() => false}
            />
          )}
          {errors.gameId ? <InlineError id={gameErrorId}>{errors.gameId}</InlineError> : null}
        </fieldset>

        <Field label="Title" error={errors.title}>
          {(p) => (
            <Input {...p} value={form.title} onChange={(e) => change({ title: e.target.value })} />
          )}
        </Field>

        <Field
          label={
            <>
              Description <span className="font-normal text-content-faint">(optional)</span>
            </>
          }
          error={errors.description}
        >
          {(p) => (
            <Textarea
              {...p}
              rows={3}
              value={form.description}
              onChange={(e) => change({ description: e.target.value })}
            />
          )}
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Region" error={errors.regionId}>
            {(p) => (
              <Select
                {...p}
                value={form.regionId}
                onChange={(e) => change({ regionId: e.target.value })}
              >
                <option value="">Choose…</option>
                {lookups.regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Language" error={errors.languageId}>
            {(p) => (
              <Select
                {...p}
                value={form.languageId}
                onChange={(e) => change({ languageId: e.target.value })}
              >
                <option value="">Choose…</option>
                {lookups.languages.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Max members" error={errors.maxMembers}>
            {(p) => (
              <Select
                {...p}
                className="tabular-nums"
                value={form.maxMembers}
                onChange={(e) => change({ maxMembers: e.target.value })}
              >
                {MEMBER_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <fieldset
          className="flex min-w-0 flex-col gap-1.5"
          aria-describedby={errors.platformIds ? platformErrorId : undefined}
        >
          <legend className="mb-1.5 text-sm font-medium text-content-primary">Platforms</legend>
          <div className="flex flex-wrap gap-2">
            {lookups.platforms.map((p) => (
              <Chip
                key={p.id}
                selected={form.platformIds.includes(p.id)}
                onClick={() => change({ platformIds: toggle(form.platformIds, p.id) })}
              >
                {p.name}
              </Chip>
            ))}
          </div>
          {errors.platformIds ? (
            <InlineError id={platformErrorId}>{errors.platformIds}</InlineError>
          ) : null}
        </fieldset>

        {formError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-sm border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-content-primary"
          >
            <Icon name="alert" size={16} className="mt-px text-danger" />
            <span>{formError}</span>
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
