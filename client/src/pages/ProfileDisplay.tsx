import { useEffect, useId, useState, type FormEvent } from 'react';
import { CONNECTION_PROVIDERS, profilePatchSchema, type ConnectionProvider } from '@faze/shared';

import {
  ProfileCard,
  ProviderTile,
  type DisplayConnection,
} from '../components/profile/ProfileCard.tsx';
import { ProfileModal } from '../components/profile/ProfileModal.tsx';
import {
  Button,
  Card,
  cx,
  ErrorNotice,
  Field,
  Icon,
  Input,
  Select,
  Skeleton,
  SkeletonText,
  Textarea,
} from '../components/ui/index.ts';
import { api, ApiError, messageOf } from '../lib/api.ts';
import {
  ACCENT_PRESETS,
  BANNER_PRESETS,
  DEFAULT_ACCENT,
  DEFAULT_BANNER,
  PROVIDERS,
  type Swatch,
} from '../lib/connections.ts';
import { fieldErrors } from '../lib/form.ts';
import type { Lookups } from '../lib/types.ts';

type Me = {
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  bannerColor: string | null;
  accentColor: string | null;
  pronouns: string | null;
  memberSince: string;
  regionId: number | null;
  micAvailable: boolean;
  platforms: string[];
  tags: string[];
  primaryGameId: number | null;
  connections: DisplayConnection[];
};

type MyGame = {
  id: number;
  title: string;
  coverUrl: string | null;
  steamAppId: number | null;
  selfRank: string | null;
  hoursPlayed: number | null;
  isPrimary: boolean;
};

type Form = {
  avatarUrl: string;
  bannerColor: string | null;
  accentColor: string | null;
  pronouns: string;
  bio: string;
  micAvailable: boolean;
  connections: DisplayConnection[];
  primaryGameId: number | null;
};

const BIO_MAX = 500;

function formFrom(me: Me): Form {
  return {
    avatarUrl: me.avatarUrl ?? '',
    bannerColor: me.bannerColor,
    accentColor: me.accentColor,
    pronouns: me.pronouns ?? '',
    bio: me.bio ?? '',
    micAvailable: me.micAvailable,
    connections: me.connections,
    primaryGameId: me.primaryGameId,
  };
}

/** Named preset swatches (a radio group) plus an exact hex value and a reset. */
function ColorField({
  label,
  value,
  presets,
  fallback,
  onChange,
}: {
  label: string;
  value: string | null;
  presets: Swatch[];
  fallback: string;
  onChange: (value: string | null) => void;
}) {
  const id = useId();
  const current = value ?? fallback;
  const [hex, setHex] = useState(current);
  useEffect(() => setHex(current), [current]);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div role="radiogroup" aria-label={`${label} presets`} className="flex flex-wrap gap-1.5">
        {presets.map(({ color, name }) => {
          const selected = current.toUpperCase() === color.toUpperCase();
          return (
            // Native radios: arrow keys move between swatches and Tab stops once.
            <label
              key={color}
              title={name}
              className={cx(
                'flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent',
                selected ? 'border-content-primary' : 'border-transparent hover:border-strong',
              )}
            >
              <input
                type="radio"
                name={`${id}-preset`}
                value={color}
                checked={selected}
                aria-label={name}
                onChange={() => onChange(color === fallback ? null : color)}
                className="sr-only"
              />
              <span
                aria-hidden
                className="flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-inset ring-content-primary/15"
                style={{ backgroundColor: color }}
              >
                {selected ? (
                  <Icon name="check" size={14} className="text-white drop-shadow" />
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={`${id}-picker`} className="sr-only">
          {label}: pick any colour
        </label>
        <input
          id={`${id}-picker`}
          type="color"
          value={current}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-12 cursor-pointer rounded-sm border border-subtle bg-surface-raised p-1"
        />
        <label htmlFor={`${id}-hex`} className="sr-only">
          {label}: hex value
        </label>
        <Input
          id={`${id}-hex`}
          value={hex}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const next = e.target.value.trim();
            setHex(next);
            if (/^#[0-9A-Fa-f]{6}$/.test(next)) onChange(next.toUpperCase());
          }}
          className="w-28 font-mono uppercase tabular-nums"
        />
        {value !== null ? (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            Reset
          </Button>
        ) : null}
      </div>
    </fieldset>
  );
}

function ConnectionsEditor({
  connections,
  onChange,
  errors,
}: {
  connections: DisplayConnection[];
  onChange: (next: DisplayConnection[]) => void;
  errors: Record<number, string>;
}) {
  const id = useId();
  const unused = CONNECTION_PROVIDERS.filter((p) => !connections.some((c) => c.provider === p));
  const [provider, setProvider] = useState<ConnectionProvider | ''>('');
  const [handle, setHandle] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const picked = provider || unused[0];

  function add() {
    if (!picked) return;
    if (handle.trim() === '') {
      setAddError(`Enter your ${PROVIDERS[picked].label} name first.`);
      document.getElementById(`${id}-handle`)?.focus();
      return;
    }
    onChange([...connections, { provider: picked, handle: handle.trim() }]);
    setHandle('');
    setProvider('');
    setAddError(null);
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">Connections</legend>
      <p className="-mt-1 text-xs text-content-muted">
        Gaming accounts other players can find you on. FAZE shows what you type and does not check
        it, so only list your own.
      </p>

      {connections.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {connections.map((c, index) => {
            const info = PROVIDERS[c.provider];
            const fieldId = `${id}-c-${c.provider}`;
            return (
              <li key={c.provider} className="flex flex-col gap-1">
                <div className="flex items-center gap-2 sm:gap-3">
                  <ProviderTile provider={c.provider} />
                  <label
                    htmlFor={fieldId}
                    className="hidden w-24 shrink-0 text-sm text-content-muted sm:block"
                  >
                    {info.label}
                  </label>
                  <Input
                    id={fieldId}
                    aria-label={info.label}
                    value={c.handle}
                    maxLength={64}
                    invalid={!!errors[index]}
                    aria-describedby={errors[index] ? `${fieldId}-error` : undefined}
                    onChange={(e) =>
                      onChange(
                        connections.map((x, i) =>
                          i === index ? { ...x, handle: e.target.value } : x,
                        ),
                      )
                    }
                    className="min-w-0 flex-1"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={`Remove ${info.label}`}
                    onClick={() => onChange(connections.filter((_, i) => i !== index))}
                  >
                    <Icon name="trash" size={16} />
                  </Button>
                </div>
                {errors[index] ? (
                  <p id={`${fieldId}-error`} className="text-sm text-danger sm:pl-[8.75rem]">
                    {errors[index]}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {unused.length > 0 && picked ? (
        <div className="flex flex-col gap-2 rounded border border-dashed border-subtle p-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor={`${id}-provider`} className="sr-only">
              Service
            </label>
            <Select
              id={`${id}-provider`}
              value={picked}
              onChange={(e) => setProvider(e.target.value as ConnectionProvider)}
              wrapperClassName="sm:w-44"
            >
              {unused.map((p) => (
                <option key={p} value={p}>
                  {PROVIDERS[p].label}
                </option>
              ))}
            </Select>
            <label htmlFor={`${id}-handle`} className="sr-only">
              {PROVIDERS[picked].label} name
            </label>
            <Input
              id={`${id}-handle`}
              value={handle}
              maxLength={64}
              placeholder={PROVIDERS[picked].placeholder}
              aria-describedby={`${id}-hint`}
              invalid={!!addError}
              onChange={(e) => {
                setHandle(e.target.value);
                setAddError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add();
                }
              }}
              className="min-w-0 flex-1"
            />
            <Button onClick={add} leadingIcon="plus" className="shrink-0">
              Add
            </Button>
          </div>
          <p id={`${id}-hint`} className="text-xs text-content-muted">
            {addError ? <span className="text-danger">{addError}</span> : PROVIDERS[picked].hint}
          </p>
        </div>
      ) : null}
    </fieldset>
  );
}

/** The Display tab: how a player looks to others, with a live preview of their card. */
export function ProfileDisplay({ active }: { active: boolean }) {
  const [me, setMe] = useState<Me | null>(null);
  const [games, setGames] = useState<MyGame[]>([]);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [connectionErrors, setConnectionErrors] = useState<Record<number, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [viewing, setViewing] = useState(false);

  // Load whenever the tab opens, so a name or game changed on Matching shows here.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setLoadError(null);
    Promise.all([
      api<Me>('/profile/me'),
      api<MyGame[]>('/profile/me/games'),
      api<Lookups>('/lookups'),
    ])
      .then(([meData, myGames, lookupData]) => {
        if (cancelled) return;
        setMe(meData);
        setGames(myGames);
        setLookups(lookupData);
        setForm((current) => (current && dirty ? current : formFrom(meData)));
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err);
      });
    return () => {
      cancelled = true;
    };
    // `dirty` is read once per load on purpose: unsaved edits survive a tab switch.
  }, [active, attempt]);

  // Bring the first invalid control into view: the save bar can be far from it.
  const errorCount = Object.keys(errors).length + Object.keys(connectionErrors).length;
  useEffect(() => {
    if (errorCount === 0) return;
    const target = document.querySelector<HTMLElement>(
      'main [role="tabpanel"]:not([hidden]) [aria-invalid="true"]',
    );
    target?.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  }, [errors, connectionErrors, errorCount]);

  if (loadError) {
    return <ErrorNotice error={loadError} onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (!me || !form || !lookups) {
    return (
      <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-4">
        <span className="sr-only">Loading your profile…</span>
        <Skeleton className="h-40 w-full" rounded="md" />
        <SkeletonText lines={4} />
      </div>
    );
  }

  function change(patch: Partial<Form>) {
    setForm((f) => (f ? { ...f, ...patch } : f));
    setSaved(false);
    setDirty(true);
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!form || !me) return;
    setErrors({});
    setConnectionErrors({});
    setFormError(null);

    const parsed = profilePatchSchema.safeParse({
      avatarUrl: form.avatarUrl.trim() || null,
      bannerColor: form.bannerColor,
      accentColor: form.accentColor,
      pronouns: form.pronouns.trim() || null,
      bio: form.bio.trim() || null,
      micAvailable: form.micAvailable,
      connections: form.connections,
    });
    if (!parsed.success) {
      const byConnection: Record<number, string> = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'connections' && typeof issue.path[1] === 'number') {
          byConnection[issue.path[1]] ??= issue.message;
        }
      }
      const fields = fieldErrors(parsed.error);
      delete fields.connections;
      if (fields.avatarUrl) fields.avatarUrl = 'Use a full image address starting with https://';
      setErrors(fields);
      setConnectionErrors(byConnection);
      return;
    }

    setSaving(true);
    try {
      const updated = await api<Me>('/profile/me', { method: 'PATCH', body: parsed.data });
      if (form.primaryGameId !== me.primaryGameId) {
        // Setting a new main game unsets the old one; "None" unsets the current one.
        const target = form.primaryGameId ?? me.primaryGameId;
        if (target !== null) {
          await api(`/profile/me/games/${target}`, {
            method: 'PATCH',
            body: { isPrimary: form.primaryGameId !== null },
          });
        }
      }
      const fresh = { ...updated, primaryGameId: form.primaryGameId };
      setMe(fresh);
      setForm(formFrom(fresh));
      setDirty(false);
      setSaved(true);
    } catch (err) {
      // Only these fields have a place on the form to show an error.
      const shown = ['avatarUrl', 'pronouns', 'bio'];
      if (err instanceof ApiError && err.field && shown.includes(err.field)) {
        setErrors({ [err.field]: err.message });
      } else setFormError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    if (!me) return;
    setForm(formFrom(me));
    setDirty(false);
    setErrors({});
    setConnectionErrors({});
    setFormError(null);
  }

  const mainGame = games.find((g) => g.id === form.primaryGameId) ?? null;
  const preview = {
    displayName: me.displayName,
    pronouns: form.pronouns.trim() || null,
    bio: form.bio.trim() || null,
    avatarUrl: form.avatarUrl.trim() || null,
    bannerColor: form.bannerColor,
    accentColor: form.accentColor,
    memberSince: me.memberSince,
    region: lookups.regions.find((r) => r.id === me.regionId)?.name ?? null,
    platforms: lookups.platforms.filter((p) => me.platforms.includes(p.slug)).map((p) => p.name),
    tags: lookups.tags.filter((t) => me.tags.includes(t.slug)).map((t) => t.name),
    micAvailable: form.micAvailable,
    mainGame: mainGame
      ? {
          title: mainGame.title,
          steamAppId: mainGame.steamAppId,
          coverUrl: mainGame.coverUrl,
          selfRank: mainGame.selfRank,
          hoursPlayed: mainGame.hoursPlayed,
        }
      : null,
    connections: form.connections.filter((c) => c.handle.trim() !== ''),
  };
  const bioLeft = BIO_MAX - form.bio.length;

  return (
    <form onSubmit={onSave} noValidate>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="flex flex-col gap-6">
            <Field
              label="Avatar image address"
              htmlFor="avatarUrl"
              optional
              error={errors.avatarUrl}
              hint="A link to a square picture, e.g. from your Steam or Discord profile. Leave empty to show your initials."
            >
              {(p) => (
                <Input
                  {...p}
                  type="url"
                  inputMode="url"
                  placeholder="https://…"
                  value={form.avatarUrl}
                  onChange={(e) => change({ avatarUrl: e.target.value })}
                />
              )}
            </Field>

            <ColorField
              label="Banner colour"
              value={form.bannerColor}
              presets={BANNER_PRESETS}
              fallback={DEFAULT_BANNER}
              onChange={(bannerColor) => change({ bannerColor })}
            />
            <ColorField
              label="Accent colour (ring around your avatar)"
              value={form.accentColor}
              presets={ACCENT_PRESETS}
              fallback={DEFAULT_ACCENT}
              onChange={(accentColor) => change({ accentColor })}
            />
          </Card>

          <Card className="flex flex-col gap-6">
            <Field label="Pronouns" htmlFor="pronouns" optional error={errors.pronouns}>
              {(p) => (
                <Input
                  {...p}
                  maxLength={40}
                  placeholder="e.g. she/her"
                  className="sm:max-w-xs"
                  value={form.pronouns}
                  onChange={(e) => change({ pronouns: e.target.value })}
                />
              )}
            </Field>

            <Field
              label="About me"
              htmlFor="bio"
              optional
              error={errors.bio}
              aside={
                <span
                  aria-hidden
                  className={cx('tabular-nums', bioLeft < 50 ? 'text-warn' : undefined)}
                >
                  {form.bio.length} / {BIO_MAX}
                </span>
              }
            >
              {(p) => (
                <>
                  <Textarea
                    {...p}
                    rows={4}
                    maxLength={BIO_MAX}
                    placeholder="What you play, when you play, what you are looking for."
                    value={form.bio}
                    onChange={(e) => change({ bio: e.target.value })}
                  />
                  {/* Spoken only near the limit, so typing is not interrupted on every key. */}
                  <p className="sr-only" aria-live="polite">
                    {bioLeft < 50 ? `${bioLeft} characters left` : ''}
                  </p>
                </>
              )}
            </Field>

            {games.length > 0 ? (
              <Field
                label="Main game"
                htmlFor="mainGame"
                hint="Shown on your card. Pick from the games on the Matching tab."
              >
                {(p) => (
                  <Select
                    {...p}
                    wrapperClassName="sm:max-w-sm"
                    value={form.primaryGameId ?? ''}
                    onChange={(e) =>
                      change({
                        primaryGameId: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  >
                    <option value="">None</option>
                    {games.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            ) : null}

            <label className="flex min-h-10 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={form.micAvailable}
                onChange={(e) => change({ micAvailable: e.target.checked })}
                className="h-5 w-5 accent-accent"
              />
              <span className="text-sm">
                I use a mic
                <span className="block text-xs text-content-muted">
                  Shows “Mic on” on your card.
                </span>
              </span>
            </label>
          </Card>

          <Card>
            <ConnectionsEditor
              connections={form.connections}
              errors={connectionErrors}
              onChange={(connections) => {
                // Errors are keyed by row position, which an edit or removal can shift.
                setConnectionErrors({});
                change({ connections });
              }}
            />
          </Card>

          <div
            className={cx(
              'sticky z-20 flex flex-wrap items-center gap-x-4 gap-y-2 rounded border bg-surface-raised/95 px-4 py-3 shadow-raised backdrop-blur',
              'bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] sm:bottom-4',
              dirty ? 'border-accent/50' : 'border-subtle',
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
              {formError ? (
                <p role="alert" className="flex items-start gap-1.5 text-danger">
                  <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </p>
              ) : errorCount > 0 ? (
                <p role="alert" className="flex items-start gap-1.5 text-danger">
                  <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
                  <span>
                    {errorCount === 1
                      ? 'One field needs attention. It is marked above.'
                      : `${errorCount} fields need attention. They are marked above.`}
                  </span>
                </p>
              ) : null}
              <p role="status">
                {saved ? (
                  <span className="flex items-center gap-1.5 font-medium text-success">
                    <Icon name="check" size={14} />
                    Saved. Other players see this now.
                  </span>
                ) : null}
              </p>
              {dirty && !saving ? (
                <p className="flex items-center gap-2 text-content-muted">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-warn" />
                  Unsaved changes
                </p>
              ) : null}
            </div>
            {dirty && !saving ? (
              <Button variant="ghost" onClick={discard}>
                Discard
              </Button>
            ) : null}
            <Button type="submit" variant="primary" busy={saving} busyLabel="Saving…">
              Save display
            </Button>
          </div>
        </div>

        <aside aria-label="Preview" className="flex flex-col gap-2 lg:sticky lg:top-20">
          <p className="text-sm text-content-muted">Preview{dirty ? ' · not saved yet' : ''}</p>
          <ProfileCard profile={preview} />
          <Button variant="ghost" size="sm" className="self-start" onClick={() => setViewing(true)}>
            Open my full profile as others see it
          </Button>
        </aside>
      </div>

      {viewing ? (
        <ProfileModal displayName={me.displayName} onClose={() => setViewing(false)} />
      ) : null}
    </form>
  );
}
