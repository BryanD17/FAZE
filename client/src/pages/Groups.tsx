import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreateGroupForm } from '../components/CreateGroupForm.tsx';
import { GroupCard } from '../components/GroupCard.tsx';
import {
  Button,
  cx,
  EmptyState,
  ErrorNotice,
  Field,
  PageHeader,
  Select,
  Skeleton,
} from '../components/ui/index.ts';
import type { Game, GroupListReply, LookupItem, Lookups } from '../lib/types.ts';
import { useApi } from '../lib/useApi.ts';

type FilterName = 'gameId' | 'platformId' | 'regionId';

const FILTER_NAMES: FilterName[] = ['gameId', 'platformId', 'regionId'];

function FilterSelect({
  label,
  name,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  name: FilterName;
  value: string;
  options: LookupItem[];
  onChange: (name: FilterName, value: string) => void;
  className?: string;
}) {
  return (
    <Field label={label} className={cx('min-w-0 flex-1 gap-1', className)}>
      {(p) => (
        <Select {...p} value={value} onChange={(e) => onChange(name, e.target.value)}>
          <option value="">Any</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

/** Placeholder grid shaped like the group cards. */
function GroupGridSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading groups…</span>
      <div aria-hidden className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded border border-subtle bg-surface-raised">
            <div className="flex gap-3.5 p-4 pb-3">
              <Skeleton className="h-16 w-12 shrink-0" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex justify-between gap-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-4 w-10" rounded="xs" />
                </div>
                <Skeleton className="h-4" style={{ width: `${80 - (i % 3) * 12}%` }} />
              </div>
            </div>
            <div className="flex gap-1.5 px-4 pb-3">
              <Skeleton className="h-5 w-16" rounded="xs" />
              <Skeleton className="h-5 w-12" rounded="xs" />
            </div>
            <div className="flex items-center justify-between border-t border-subtle px-4 py-2.5">
              <Skeleton className="h-6 w-28" rounded="full" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Groups() {
  const [params, setParams] = useSearchParams();
  const [creating, setCreating] = useState(false);
  const lookups = useApi<Lookups>('/lookups');
  const popular = useApi<Game[]>('/games/popular');
  const list = useApi<GroupListReply>(`/groups?${params}`);

  const page = list.data?.page ?? 1;
  const filterError = lookups.error ?? popular.error;
  const gameOptions = (popular.data ?? []).map((g) => ({ id: g.id, name: g.title }));
  const filtered = FILTER_NAMES.some((key) => params.has(key));

  function setFilter(name: FilterName, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete('page');
    setParams(next);
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    for (const key of FILTER_NAMES) next.delete(key);
    next.delete('page');
    setParams(next);
  }

  function goToPage(target: number) {
    const next = new URLSearchParams(params);
    if (target > 1) next.set('page', String(target));
    else next.delete('page');
    setParams(next);
  }

  const createButton = lookups.data ? (
    <Button variant="primary" leadingIcon="plus" onClick={() => setCreating(true)}>
      Create group
    </Button>
  ) : null;

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 sm:px-6">
      <PageHeader
        icon="users"
        title="Groups"
        description="Browse open squads by game, platform and region, or start your own."
        actions={createButton}
        className="!mb-5"
      />

      <div className="z-30 -mx-4 mb-5 border-b border-subtle bg-surface px-4 pb-4 pt-1 sm:sticky sm:top-14 sm:-mx-6 sm:px-6 sm:py-3">
        <div
          role="group"
          aria-label="Filters"
          className="grid grid-cols-2 gap-3 sm:flex sm:items-end"
        >
          <FilterSelect
            label="Game"
            name="gameId"
            value={params.get('gameId') ?? ''}
            options={gameOptions}
            onChange={setFilter}
            className="col-span-2 sm:flex-[1.4]"
          />
          <FilterSelect
            label="Platform"
            name="platformId"
            value={params.get('platformId') ?? ''}
            options={lookups.data?.platforms ?? []}
            onChange={setFilter}
          />
          <FilterSelect
            label="Region"
            name="regionId"
            value={params.get('regionId') ?? ''}
            options={lookups.data?.regions ?? []}
            onChange={setFilter}
          />
          {filtered ? (
            <Button
              variant="ghost"
              leadingIcon="x"
              onClick={clearFilters}
              className="col-span-2 justify-self-start sm:shrink-0"
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {filterError ? (
        <div className="mb-4">
          <ErrorNotice
            error={filterError}
            onRetry={() => {
              lookups.reload();
              popular.reload();
            }}
          />
        </div>
      ) : null}

      {list.error ? (
        <ErrorNotice error={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <GroupGridSkeleton />
      ) : list.data.groups.length === 0 ? (
        <EmptyState
          icon={filtered ? 'filter' : 'users'}
          action={
            page > 1 ? (
              <Button variant="secondary" leadingIcon="chevron-left" onClick={() => goToPage(1)}>
                Back to first page
              </Button>
            ) : filtered ? (
              <Button variant="secondary" leadingIcon="x" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : lookups.data ? (
              <Button variant="secondary" leadingIcon="plus" onClick={() => setCreating(true)}>
                Create group
              </Button>
            ) : null
          }
        >
          {page > 1
            ? 'There are no more groups on this page.'
            : filtered
              ? 'No groups match these filters yet. Try “Any” on one of them, or create a group.'
              : 'No open groups yet. Be the first: press “Create group”.'}
        </EmptyState>
      ) : (
        <ul aria-label="Groups" className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {list.data.groups.map((g) => (
            <GroupCard key={g.groupId} group={g} />
          ))}
        </ul>
      )}

      {list.data && (page > 1 || list.data.hasMore) && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            leadingIcon="chevron-left"
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm tabular-nums text-content-muted">Page {page}</span>
          <Button
            variant="secondary"
            trailingIcon="chevron-right"
            disabled={!list.data.hasMore}
            onClick={() => goToPage(page + 1)}
          >
            Next
          </Button>
        </nav>
      )}

      {creating && lookups.data ? (
        <CreateGroupForm lookups={lookups.data} onCancel={() => setCreating(false)} />
      ) : null}
    </main>
  );
}
