import { useEffect, useId, useState, type FormEvent } from 'react';
import { CONNECTION_PROVIDERS, profilePatchSchema, type ConnectionProvider } from '@faze/shared';

import {
  Field,
  fieldErrors,
  focusFirstInvalid,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/Field.tsx';
import { ErrorNotice, Loading } from '../components/LoadState.tsx';
import { ProfileCard, ProviderTile, type DisplayConnection } from '../components/ProfileCard.tsx';
import { ProfileModal } from '../components/ProfileModal.tsx';
import { api, ApiError, messageOf } from '../lib/api.ts';
import {
  ACCENT_PRESETS,
  BANNER_PRESETS,
  DEFAULT_ACCENT,
  DEFAULT_BANNER,
  PROVIDERS,
  type Swatch,
} from '../lib/connections.ts';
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

/** A row of preset swatches plus an exact hex value, the pattern most editors settle on. */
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
      <div role="radiogroup" aria-label={`${label} presets`} className="flex flex-wrap gap-2">
        {presets.map(({ color, name }) => {
          const selected = current.toUpperCase() === color.toUpperCase();
          return (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={name}
              title={name}
              onClick={() => onChange(color === fallback ? null : color)}
              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                selected ? 'border-content-primary' : 'border-transparent hover:border-subtle'
              }`}
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full"
                style={{ backgroundColor: color }}
              >
                {selected && (
                  <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                    <path
                      d="M3 8.5l3 3 7-7"
                      stroke="#F4F3EE"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M3 8.5l3 3 7-7"
                      stroke="#12162B"
                      strokeWidth="0.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.5"
                    />
                  </svg>
                )}
              </span>
            </button>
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
        <input
          id={`${id}-hex`}
          value={hex}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const next = e.target.value.trim();
            setHex(next);
            if (/^#[0-9A-Fa-f]{6}$/.test(next)) onChange(next.toUpperCase());
          }}
          className={`${inputClass} w-28 font-mono uppercase tabular-nums`}
        />
        {value !== null && (
          <button
            type="button"
            className="min-h-10 rounded-sm px-2 text-sm text-accent hover:text-accent-hover"
            onClick={() => onChange(null)}
          >
            Reset
          </button>
        )}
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
      <p className="-mt-1 text-sm text-content-faint">
        Gaming accounts other players can find you on. FAZE shows what you type and does not check
        it, so only list your own.
      </p>

      {connections.length > 0 && (
        <ul className="flex flex-col gap-2">
          {connections.map((c, index) => {
            const info = PROVIDERS[c.provider];
            const fieldId = `${id}-c-${c.provider}`;
            return (
              <li key={c.provider} className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <ProviderTile provider={c.provider} />
                  <label htmlFor={fieldId} className="w-24 shrink-0 text-sm text-content-muted">
                    {info.label}
                  </label>
                  <input
                    id={fieldId}
                    value={c.handle}
                    maxLength={64}
                    aria-invalid={errors[index] ? true : undefined}
                    aria-describedby={errors[index] ? `${fieldId}-error` : undefined}
                    onChange={(e) =>
                      onChange(
                        connections.map((x, i) =>
                          i === index ? { ...x, handle: e.target.value } : x,
                        ),
                      )
                    }
                    className={inputClass}
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${info.label}`}
                    onClick={() => onChange(connections.filter((_, i) => i !== index))}
                    className={`${secondaryButtonClass} shrink-0`}
                  >
                    Remove
                  </button>
                </div>
                {errors[index] && (
                  <p id={`${fieldId}-error`} className="pl-[8.75rem] text-sm text-danger">
                    {errors[index]}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {unused.length > 0 && picked && (
        <div className="flex flex-col gap-2 rounded-sm border border-dashed border-subtle p-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor={`${id}-provider`} className="sr-only">
              Service
            </label>
            <select
              id={`${id}-provider`}
              value={picked}
              onChange={(e) => setProvider(e.target.value as ConnectionProvider)}
              className={`${inputClass} sm:w-44`}
            >
              {unused.map((p) => (
                <option key={p} value={p}>
                  {PROVIDERS[p].label}
                </option>
              ))}
            </select>
            <label htmlFor={`${id}-handle`} className="sr-only">
              {PROVIDERS[picked].label} name
            </label>
            <input
              id={`${id}-handle`}
              value={handle}
              maxLength={64}
              placeholder={PROVIDERS[picked].placeholder}
              aria-describedby={`${id}-hint`}
              aria-invalid={addError ? true : undefined}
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
              className={inputClass}
            />
            <button type="button" onClick={add} className={`${secondaryButtonClass} shrink-0 px-4`}>
              Add
            </button>
          </div>
          <p id={`${id}-hint`} className="text-sm text-content-faint">
            {addError ? <span className="text-danger">{addError}</span> : PROVIDERS[picked].hint}
          </p>
        </div>
      )}
    </fieldset>
  );
}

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

  // Load again whenever the tab is opened, so a name changed on the other tab shows here.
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

  if (loadError) {
    return <ErrorNotice error={loadError} onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (!me || !form || !lookups) return <Loading label="Loading your profile…" />;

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
      if (fields.avatarUrl) fields.avatarUrl = 'Use a full image address starting with https://';
      setErrors(fields);
      setConnectionErrors(byConnection);
      focusFirstInvalid();
      return;
    }

    setSaving(true);
    try {
      const updated = await api<Me>('/profile/me', { method: 'PATCH', body: parsed.data });
      if (form.primaryGameId !== me.primaryGameId) {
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
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
      else setFormError(messageOf(err));
    } finally {
      setSaving(false);
    }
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
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <p className="max-w-prose text-content-muted">
            How you look to other players. None of this changes your match scores.
          </p>

          <Field
            label="Avatar image address"
            htmlFor="avatarUrl"
            error={errors.avatarUrl}
            hint="A link to a square picture, e.g. from your Steam or Discord profile. Leave empty to show your initial."
          >
            <input
              id="avatarUrl"
              type="url"
              inputMode="url"
              placeholder="https://…"
              className={inputClass}
              value={form.avatarUrl}
              onChange={(e) => change({ avatarUrl: e.target.value })}
            />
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

          <Field label="Pronouns" htmlFor="pronouns" error={errors.pronouns} hint="Optional.">
            <input
              id="pronouns"
              maxLength={40}
              placeholder="e.g. she/her"
              className={`${inputClass} sm:max-w-xs`}
              value={form.pronouns}
              onChange={(e) => change({ pronouns: e.target.value })}
            />
          </Field>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="bio" className="text-sm font-medium">
                About me
              </label>
              <span
                className={`text-xs tabular-nums ${bioLeft < 50 ? 'text-warn' : 'text-content-faint'}`}
                aria-hidden
              >
                {form.bio.length} / {BIO_MAX}
              </span>
            </div>
            <textarea
              id="bio"
              rows={4}
              maxLength={BIO_MAX}
              placeholder="What you play, when you play, what you are looking for."
              aria-describedby="bio-count"
              className={inputClass}
              value={form.bio}
              onChange={(e) => change({ bio: e.target.value })}
            />
            {/* Spoken only near the limit, so typing is not interrupted on every key. */}
            <p id="bio-count" className="sr-only" aria-live="polite">
              {bioLeft < 50 ? `${bioLeft} characters left` : ''}
            </p>
            {errors.bio && <p className="text-sm text-danger">{errors.bio}</p>}
          </div>

          {games.length > 0 && (
            <Field
              label="Main game"
              htmlFor="mainGame"
              hint="Shown on your card. Pick from the games on the Matching tab."
            >
              <select
                id="mainGame"
                className={`${inputClass} sm:max-w-sm`}
                value={form.primaryGameId ?? ''}
                onChange={(e) =>
                  change({ primaryGameId: e.target.value === '' ? null : Number(e.target.value) })
                }
              >
                <option value="">None</option>
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={form.micAvailable}
              onChange={(e) => change({ micAvailable: e.target.checked })}
              className="h-5 w-5 accent-accent"
            />
            <span>
              I use a mic
              <span className="block text-sm text-content-faint">Shows “Mic on” on your card.</span>
            </span>
          </label>

          <ConnectionsEditor
            connections={form.connections}
            errors={connectionErrors}
            onChange={(connections) => change({ connections })}
          />
        </div>

        <aside aria-label="Preview" className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-sm text-content-muted">
            Preview{dirty ? ' · not saved yet' : ''}
          </p>
          <ProfileCard profile={preview} />
          <button
            type="button"
            onClick={() => setViewing(true)}
            className="mt-3 min-h-10 text-sm text-accent hover:text-accent-hover"
          >
            Open my full profile as others see it
          </button>
        </aside>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-10 flex flex-wrap items-center gap-4 border-t border-subtle bg-surface px-4 py-3">
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? 'Saving…' : 'Save display'}
        </button>
        {dirty && !saving && (
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => {
              setForm(formFrom(me));
              setDirty(false);
              setErrors({});
              setConnectionErrors({});
            }}
          >
            Discard changes
          </button>
        )}
        <p role="status" className="text-sm">
          {formError ? (
            <span className="text-danger">{formError}</span>
          ) : saved ? (
            <span className="text-success">Saved. Other players see this now.</span>
          ) : dirty ? (
            <span className="text-warn">Unsaved changes</span>
          ) : null}
        </p>
      </div>

      {viewing && <ProfileModal displayName={me.displayName} onClose={() => setViewing(false)} />}
    </form>
  );
}
