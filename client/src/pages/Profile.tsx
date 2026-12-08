import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { availabilitySetSchema, displayNameSchema, type LocalAvailabilitySlot } from '@faze/shared';
import { AvailabilityGrid } from '../components/AvailabilityGrid.tsx';
import { FavouriteGames, type FavouriteGame } from '../components/profile/FavouriteGames.tsx';
import { ProfileStrength } from '../components/profile/ProfileStrength.tsx';
import { ProfileDisplay } from './ProfileDisplay.tsx';
import {
  Button,
  Card,
  Chip,
  cx,
  ErrorNotice,
  Field,
  Icon,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Tabs,
  type IconName,
} from '../components/ui/index.ts';
import { api, ApiError, messageOf } from '../lib/api.ts';
import { cellsToSlots, countHours, slotsToCells, type Cells } from '../lib/availabilityGrid.ts';
import { toggle } from '../lib/list.ts';
import type { Lookups } from '../lib/types.ts';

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

/** What "unsaved changes" compares: the editable values only, order-insensitive for sets. */
function snapshot(f: Form) {
  return JSON.stringify([
    f.displayName,
    f.regionId,
    f.timezone,
    [...f.platformIds].sort((a, b) => a - b),
    [...f.tagIds].sort((a, b) => a - b),
    f.cells,
  ]);
}

const TIMEZONES = Intl.supportedValuesOf('timeZone');
const BROWSER_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const MAX_TAGS = 5;
const FIELDS = ['displayName', 'regionId', 'timezone', 'platformIds', 'tagIds', 'availability'];

/** Section anchors (profile strength links to them). */
const SECTION = {
  identity: 'profile-identity',
  platforms: 'profile-platforms',
  playStyle: 'profile-play-style',
  availability: 'profile-availability',
  games: 'profile-games',
} as const;

/** The facts the match score reads: identity, platforms, play style, games and free time. */
function MatchingTab() {
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [baseline, setBaseline] = useState<string | null>(null);
  const [games, setGames] = useState<FavouriteGame[]>([]);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const [gameError, setGameError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<number[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    Promise.all([
      api<Lookups>('/lookups'),
      api<Me>('/profile/me'),
      api<FavouriteGame[]>('/profile/me/games'),
      api<Availability>('/profile/me/availability'),
    ])
      .then(([lookupData, me, myGames, availability]) => {
        if (cancelled) return;
        setLookups(lookupData);
        setGames(myGames);
        const loaded: Form = {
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
        };
        setForm(loaded);
        setBaseline(snapshot(loaded));
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  // The sticky save bar can sit far from the field that failed, so bring the
  // first error into view (and focus it when it is a control).
  const errorCount = Object.keys(errors).length;
  useEffect(() => {
    if (errorCount === 0) return;
    const target = document.querySelector<HTMLElement>(
      'main [role="tabpanel"]:not([hidden]) :is([aria-invalid="true"], [data-section-error])',
    );
    if (!target) return;
    target.scrollIntoView({ block: 'center' });
    if (target.matches('input, select, textarea')) target.focus({ preventScroll: true });
  }, [errors, errorCount]);

  if (loadError) {
    return (
      <>
        <ErrorNotice error={loadError} onRetry={() => setLoadAttempt((n) => n + 1)} />
      </>
    );
  }
  if (!lookups || !form) {
    return (
      <>
        <ProfileSkeleton />
      </>
    );
  }

  function change(patch: Partial<Form>) {
    setForm((f) => (f ? { ...f, ...patch } : f));
    setSaved(false);
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!form || saving) return;
    setErrors({});
    setFormError(null);
    setSaved(false);

    const name = displayNameSchema.safeParse(form.displayName);
    if (!name.success) {
      setErrors({ displayName: name.error.issues[0]?.message ?? 'Invalid display name.' });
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
      // Show the trimmed name that was stored, and the slots as the server saved them.
      const fresh = { displayName: name.data, ...fromSlots(availability.local) };
      change(fresh);
      setBaseline(snapshot({ ...form, ...fresh }));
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
      setGames(
        await api<FavouriteGame[]>('/profile/me/games', { method: 'POST', body: { gameId } }),
      );
    } catch (err) {
      setGameError(messageOf(err));
    }
  }

  async function removeGame(gameId: number) {
    setGameError(null);
    setRemoving((ids) => [...ids, gameId]);
    try {
      await api(`/profile/me/games/${gameId}`, { method: 'DELETE' });
      setGames((list) => list.filter((g) => g.id !== gameId));
    } catch (err) {
      setGameError(messageOf(err));
    } finally {
      setRemoving((ids) => ids.filter((id) => id !== gameId));
    }
  }

  const dirty = baseline !== null && snapshot(form) !== baseline;
  const hours = countHours(form.cells);
  const steps = [
    { label: 'Set your region', done: form.regionId !== '', target: SECTION.identity },
    { label: 'Add a favourite game', done: games.length > 0, target: SECTION.games },
    { label: 'Pick a platform', done: form.platformIds.length > 0, target: SECTION.platforms },
    { label: 'Mark your free time', done: hours > 0, target: SECTION.availability },
  ];

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <form onSubmit={onSave} noValidate className="flex min-w-0 flex-col gap-4">
          <SectionCard id={SECTION.identity} legend="Identity" icon="user">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Display name" htmlFor="displayName" error={errors.displayName}>
                {(p) => (
                  <Input
                    {...p}
                    autoComplete="nickname"
                    value={form.displayName}
                    onChange={(e) => change({ displayName: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Region" htmlFor="region" error={errors.regionId}>
                {(p) => (
                  <Select
                    {...p}
                    value={form.regionId}
                    onChange={(e) => change({ regionId: e.target.value })}
                  >
                    <option value="">Not set</option>
                    {lookups.regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          </SectionCard>

          <SectionCard
            id={SECTION.platforms}
            legend="Platforms"
            icon="monitor"
            description="Where you play. Groups list the platforms they use."
            error={errors.platformIds}
          >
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
          </SectionCard>

          <SectionCard
            id={SECTION.playStyle}
            legend="Play style"
            icon="sparkles"
            description={`Pick up to ${MAX_TAGS} that describe how you like to play.`}
            aside={
              <span
                className={cx(
                  'text-sm font-semibold tabular-nums',
                  form.tagIds.length >= MAX_TAGS ? 'text-warn' : 'text-content-muted',
                )}
              >
                {form.tagIds.length} / {MAX_TAGS}
                <span className="sr-only"> selected</span>
              </span>
            }
            error={errors.tagIds}
          >
            <div className="flex flex-wrap gap-2">
              {lookups.tags.map((t) => {
                const checked = form.tagIds.includes(t.id);
                return (
                  <Chip
                    key={t.id}
                    selected={checked}
                    disabled={!checked && form.tagIds.length >= MAX_TAGS}
                    onClick={() => change({ tagIds: toggle(form.tagIds, t.id) })}
                  >
                    {t.name}
                  </Chip>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard
            id={SECTION.availability}
            legend="Weekly availability"
            icon="calendar"
            description="The hours you are usually free to play. Free time is 30 points of every match."
            error={errors.availability}
          >
            <div className="flex flex-col gap-4">
              <Field
                label="Timezone"
                htmlFor="timezone"
                error={errors.timezone}
                className="sm:max-w-xs"
              >
                {(p) => (
                  <Select
                    {...p}
                    value={form.timezone}
                    onChange={(e) => change({ timezone: e.target.value })}
                  >
                    {!TIMEZONES.includes(form.timezone) && (
                      <option value={form.timezone}>{form.timezone}</option>
                    )}
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <AvailabilityGrid
                cells={form.cells}
                timezone={form.timezone}
                onChange={(cells) => change({ cells, gridChanged: true })}
              />
              {form.rounded && (
                <p className="flex items-start gap-2 rounded-sm border border-warn/30 bg-warn/10 px-3 py-2 text-sm text-content-primary">
                  <Icon name="info" size={16} className="mt-px text-warn" />
                  {form.gridChanged
                    ? 'Some saved times did not start on the hour. Saving now stores the whole hours shown in the grid.'
                    : 'Some saved times do not start on the hour, so the grid shows the whole hour. They stay exactly as saved unless you change the grid.'}
                </p>
              )}
            </div>
          </SectionCard>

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
                    Saved.
                  </span>
                ) : null}
              </p>
              {dirty && !saving ? (
                <p className="flex items-center gap-2 text-content-muted">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-warn" />
                  Unsaved changes
                </p>
              ) : !saved && !formError && errorCount === 0 ? (
                <p className="hidden text-content-muted sm:block">
                  Changes above are saved together.
                </p>
              ) : null}
            </div>
            <Button type="submit" variant="primary" busy={saving} busyLabel="Saving…">
              Save profile
            </Button>
          </div>
        </form>

        <aside aria-label="Profile summary" className="flex min-w-0 flex-col gap-4">
          <ProfileStrength steps={steps} />
          <FavouriteGames
            id={SECTION.games}
            games={games}
            removing={removing}
            onRemove={(id) => void removeGame(id)}
            onAdd={(g) => void addGame(g.id)}
            error={gameError}
          />
        </aside>
      </div>
    </>
  );
}

/** A form card whose title is the group's `legend`. */
function SectionCard({
  id,
  legend,
  icon,
  description,
  aside,
  error,
  children,
}: {
  id: string;
  legend: string;
  icon: IconName;
  description?: string;
  aside?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <Card id={id} className="scroll-mt-20">
      <fieldset className="relative min-w-0">
        <legend className="float-left mb-1 flex w-full items-center gap-2 pr-16 text-lg font-semibold">
          <Icon name={icon} size={18} className="text-content-muted" />
          {legend}
        </legend>
        {aside ? <div className="absolute right-0 top-0.5">{aside}</div> : null}
        <div className="clear-both">
          {description ? <p className="mb-4 text-sm text-content-muted">{description}</p> : null}
          {!description ? <div className="h-3" /> : null}
          {children}
          {error ? (
            <p data-section-error className="mt-3 flex items-start gap-1.5 text-sm text-danger">
              <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </p>
          ) : null}
        </div>
      </fieldset>
    </Card>
  );
}

type ProfileTab = 'matching' | 'display';

/**
 * Two tabs: Matching (what the score reads) and Display (how others see you).
 * Both stay mounted so unsaved edits survive a switch; `?tab=display` opens the second.
 */
export function Profile() {
  const [params, setParams] = useSearchParams();
  const tab: ProfileTab = params.get('tab') === 'display' ? 'display' : 'matching';

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 sm:px-6">
      <PageHeader
        icon="user"
        title="Your profile"
        description={
          tab === 'display'
            ? 'How other players see you. None of this changes your match scores.'
            : 'Your games, region and free time decide which groups you match.'
        }
      />
      <Tabs
        label="Profile sections"
        value={tab}
        onChange={(next) =>
          setParams(next === 'display' ? { tab: 'display' } : {}, { replace: true })
        }
        keepMounted
        panelClassName="pt-6"
        items={[
          { id: 'matching', label: 'Matching', icon: 'target', panel: <MatchingTab /> },
          {
            id: 'display',
            label: 'Display',
            icon: 'user',
            panel: <ProfileDisplay active={tab === 'display'} />,
          },
        ]}
      />
    </main>
  );
}

function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]"
    >
      <span className="sr-only">Loading your profile…</span>
      <div aria-hidden className="flex flex-col gap-4">
        {[2, 1, 1, 6].map((rows, i) => (
          <div key={i} className="rounded border border-subtle bg-surface-raised p-5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="mt-2 h-3 w-64 max-w-full" />
            <div className="mt-4 flex flex-col gap-2">
              {Array.from({ length: rows }, (_, r) => (
                <Skeleton key={r} className="h-9" />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden className="flex flex-col gap-4">
        <div className="rounded border border-subtle bg-surface-raised p-5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-4 h-1.5 w-full" rounded="full" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="mt-3 h-4 w-40" />
          ))}
        </div>
        <div className="rounded border border-subtle bg-surface-raised p-5">
          <Skeleton className="h-5 w-36" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="mt-3 flex items-center gap-3">
              <Skeleton className="h-12 w-9" />
              <Skeleton className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
