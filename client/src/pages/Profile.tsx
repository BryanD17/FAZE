import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { availabilitySetSchema, displayNameSchema, type LocalAvailabilitySlot } from '@faze/shared';
import {
  ChipCheckbox,
  Field,
  focusFirstInvalid,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/Field.tsx';
import { useSearchParams } from 'react-router-dom';
import { AvailabilityGrid } from '../components/AvailabilityGrid.tsx';
import { Tabs } from '../components/ProfileCard.tsx';
import { ProfileDisplay } from './ProfileDisplay.tsx';
import { GameSearch } from '../components/GameSearch.tsx';
import { GameTile } from '../components/GroupCard.tsx';
import { ErrorNotice, Loading } from '../components/LoadState.tsx';
import { api, ApiError, messageOf } from '../lib/api.ts';
import { cellsToSlots, slotsToCells, type Cells } from '../lib/availabilityGrid.ts';
import { toggle } from '../lib/list.ts';
import type { Game, Lookups } from '../lib/types.ts';

type Me = {
  displayName: string;
  regionId: number | null;
  timezone: string;
  platforms: string[];
  tags: string[];
};
type Availability = { timezone: string; local: LocalAvailabilitySlot[] };

type Form = {
  displayName: string;
  regionId: string;
  timezone: string;
  platformIds: number[];
  tagIds: number[];
  /** The slots as last loaded or saved; sent back unchanged if the grid was not touched. */
  slots: LocalAvailabilitySlot[];
  cells: Cells;
  /** True once the person changes the grid, so untouched half-hour slots are not rounded. */
  gridChanged: boolean;
  /** True when a saved slot did not start or end on the hour. */
  rounded: boolean;
};

function fromSlots(slots: LocalAvailabilitySlot[]) {
  const { cells, rounded } = slotsToCells(slots);
  return { slots, cells, rounded, gridChanged: false };
}
const BROWSER_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
// The player's own zone first, so most people never scroll the list of about 400.
const TIMEZONES = [
  BROWSER_TIMEZONE,
  ...Intl.supportedValuesOf('timeZone').filter((tz) => tz !== BROWSER_TIMEZONE),
];
const MAX_TAGS = 5;
const FIELDS = ['displayName', 'regionId', 'timezone', 'platformIds', 'tagIds', 'availability'];

function ProfileMatching() {
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [gameError, setGameError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    Promise.all([
      api<Lookups>('/lookups'),
      api<Me>('/profile/me'),
      api<Game[]>('/profile/me/games'),
      api<Availability>('/profile/me/availability'),
    ])
      .then(([lookupData, me, myGames, availability]) => {
        if (cancelled) return;
        setLookups(lookupData);
        setGames(myGames);
        setForm({
          displayName: me.displayName,
          regionId: me.regionId === null ? '' : String(me.regionId),
          // New profiles start on UTC; suggest the browser's zone until they save times.
          timezone:
            me.timezone === 'UTC' && availability.local.length === 0
              ? BROWSER_TIMEZONE
              : me.timezone,
          platformIds: lookupData.platforms
            .filter((p) => me.platforms.includes(p.slug))
            .map((p) => p.id),
          tagIds: lookupData.tags.filter((t) => me.tags.includes(t.slug)).map((t) => t.id),
          ...fromSlots(availability.local),
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  if (loadError) {
    return (
      <Shell>
        <ErrorNotice error={loadError} onRetry={() => setLoadAttempt((n) => n + 1)} />
      </Shell>
    );
  }
  if (!lookups || !form) {
    return (
      <Shell>
        <Loading label="Loading your profile…" />
      </Shell>
    );
  }

  function change(patch: Partial<Form>) {
    setForm((f) => (f ? { ...f, ...patch } : f));
    setSaved(false);
    setDirty(true);
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setErrors({});
    setFormError(null);
    setSaved(false);

    const name = displayNameSchema.safeParse(form.displayName);
    if (!name.success) {
      setErrors({ displayName: name.error.issues[0]?.message ?? 'Invalid display name.' });
      focusFirstInvalid();
      return;
    }
    const slots = availabilitySetSchema.safeParse(
      form.gridChanged ? cellsToSlots(form.cells) : form.slots,
    );
    if (!slots.success) {
      const tooMany = slots.error.issues.some((i) => i.code === 'too_big' && i.path.length === 0);
      setErrors({
        availability: tooMany
          ? 'That is more than 50 separate blocks of time. Join some neighbouring hours together.'
          : (slots.error.issues[0]?.message ?? 'Invalid time.'),
      });
      return;
    }

    setSaving(true);
    try {
      await api('/profile/me', {
        method: 'PATCH',
        body: {
          displayName: name.data,
          regionId: form.regionId ? Number(form.regionId) : null,
          timezone: form.timezone,
        },
      });
      await api('/profile/me/platforms', {
        method: 'PUT',
        body: { platformIds: form.platformIds },
      });
      await api('/profile/me/tags', { method: 'PUT', body: { tagIds: form.tagIds } });
      const availability = await api<Availability>('/profile/me/availability', {
        method: 'PUT',
        body: slots.data,
      });
      change(fromSlots(availability.local));
      setDirty(false);
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError && err.field && FIELDS.includes(err.field)) {
        setErrors({ [err.field]: err.message });
      } else {
        setFormError(messageOf(err));
      }
    } finally {
      setSaving(false);
    }
  }

  async function addGame(gameId: number) {
    setGameError(null);
    try {
      setGames(await api<Game[]>('/profile/me/games', { method: 'POST', body: { gameId } }));
    } catch (err) {
      setGameError(messageOf(err));
    }
  }

  async function removeGame(gameId: number) {
    setGameError(null);
    try {
      await api(`/profile/me/games/${gameId}`, { method: 'DELETE' });
      setGames((list) => list.filter((g) => g.id !== gameId));
    } catch (err) {
      setGameError(messageOf(err));
    }
  }

  return (
    <Shell>
      <p className="-mt-2 mb-8 max-w-prose text-content-muted">
        Matches are scored from three things here: your games (50 points), your region (20) and the
        hours you are free (up to 30).
      </p>

      <Section title="Your games" note="50 points · saved as soon as you add or remove one">
        {games.length === 0 ? (
          <p className="text-sm text-content-muted">
            No games added yet. Search below to add the games you play; without one, no group can
            score more than half.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {games.map((g) => (
              <li
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-sm border border-subtle bg-surface-raised px-3 py-2"
              >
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
                  className={secondaryButtonClass}
                  aria-label={`Remove ${g.title}`}
                  onClick={() => void removeGame(g.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <GameSearch
          onPick={(g) => void addGame(g.id)}
          isPicked={(g) => games.some((mine) => mine.id === g.id)}
          error={gameError}
        />
      </Section>

      <form onSubmit={onSave} noValidate className="flex flex-col">
        <Section title="About you">
          <Field
            label="Display name"
            htmlFor="displayName"
            error={errors.displayName}
            hint="What other players see."
          >
            <input
              id="displayName"
              className={inputClass}
              value={form.displayName}
              onChange={(e) => change({ displayName: e.target.value })}
            />
          </Field>

          <Field
            label="Region"
            htmlFor="region"
            error={errors.regionId}
            hint="20 points when a group is in the same region."
          >
            <select
              id="region"
              className={inputClass}
              value={form.regionId}
              onChange={(e) => change({ regionId: e.target.value })}
            >
              <option value="">Not set</option>
              {lookups.regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
        </Section>

        <Section
          title="Weekly availability"
          note="Up to 30 points for hours you share with a group's members"
        >
          <Field label="Time zone" htmlFor="timezone" error={errors.timezone}>
            <select
              id="timezone"
              className={inputClass}
              value={form.timezone}
              onChange={(e) => change({ timezone: e.target.value })}
            >
              {!TIMEZONES.includes(form.timezone) && (
                <option value={form.timezone}>{form.timezone}</option>
              )}
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz === BROWSER_TIMEZONE ? `${tz} (this device)` : tz}
                </option>
              ))}
            </select>
          </Field>
          <AvailabilityGrid
            cells={form.cells}
            timezone={form.timezone}
            onChange={(cells) => change({ cells, gridChanged: true })}
          />
          {form.rounded && (
            <p className="text-sm text-content-muted">
              {form.gridChanged
                ? 'Some saved times did not start on the hour. Saving now stores the whole hours shown in the grid.'
                : 'Some saved times do not start on the hour, so the grid shows the whole hour. They stay exactly as saved unless you change the grid.'}
            </p>
          )}
          {errors.availability && (
            <p role="alert" className="text-sm text-danger">
              {errors.availability}
            </p>
          )}
        </Section>

        <Section
          title="How you play"
          note="Shown to other players; these do not change match scores"
        >
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Platforms</legend>
            <div className="flex flex-wrap gap-2">
              {lookups.platforms.map((p) => (
                <ChipCheckbox
                  key={p.id}
                  checked={form.platformIds.includes(p.id)}
                  onChange={() => change({ platformIds: toggle(form.platformIds, p.id) })}
                >
                  {p.name}
                </ChipCheckbox>
              ))}
            </div>
            {errors.platformIds && <p className="text-sm text-danger">{errors.platformIds}</p>}
          </fieldset>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">
              Play style <span className="font-normal text-content-muted">(up to {MAX_TAGS})</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {lookups.tags.map((t) => {
                const checked = form.tagIds.includes(t.id);
                return (
                  <ChipCheckbox
                    key={t.id}
                    checked={checked}
                    disabled={!checked && form.tagIds.length >= MAX_TAGS}
                    onChange={() => change({ tagIds: toggle(form.tagIds, t.id) })}
                  >
                    {t.name}
                  </ChipCheckbox>
                );
              })}
            </div>
            {errors.tagIds && <p className="text-sm text-danger">{errors.tagIds}</p>}
          </fieldset>
        </Section>

        {/* Stays in view while the player scrolls the long form, so unsaved edits are never lost by surprise. */}
        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-4 border-t border-subtle bg-surface px-4 py-3">
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
          <p role="status" className="text-sm">
            {formError ? (
              <span className="text-danger">{formError}</span>
            ) : saved ? (
              <span className="text-success">Saved. Your matches use the new details now.</span>
            ) : dirty ? (
              <span className="text-warn">Unsaved changes</span>
            ) : null}
          </p>
        </div>
      </form>
    </Shell>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mb-10 flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {note && <p className="mt-1 text-sm text-content-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return <div className="max-w-2xl">{children}</div>;
}

type ProfileTab = 'matching' | 'display';

/**
 * Two tabs: what the match score uses, and how other players see you. Both
 * stay mounted, so unsaved edits on one survive a look at the other.
 */
export function Profile() {
  const [params, setParams] = useSearchParams();
  const tab: ProfileTab = params.get('tab') === 'display' ? 'display' : 'matching';
  const setTab = (next: ProfileTab) =>
    setParams(next === 'display' ? { tab: 'display' } : {}, { replace: true });

  return (
    <main className="mx-auto max-w-5xl px-4 pt-10">
      <h1 className="mb-6 text-3xl font-semibold">Your profile</h1>
      <Tabs
        label="Profile sections"
        idPrefix="profile"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'matching', label: 'Matching' },
          { id: 'display', label: 'Display' },
        ]}
      />
      <div
        role="tabpanel"
        id="profile-panel-matching"
        aria-labelledby="profile-tab-matching"
        hidden={tab !== 'matching'}
        className="pt-8"
      >
        <ProfileMatching />
      </div>
      <div
        role="tabpanel"
        id="profile-panel-display"
        aria-labelledby="profile-tab-display"
        hidden={tab !== 'display'}
        className="pt-8"
      >
        <ProfileDisplay active={tab === 'display'} />
      </div>
    </main>
  );
}
