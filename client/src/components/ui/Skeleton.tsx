import type { CSSProperties, ReactNode } from 'react';
import { cx } from './cx.ts';

export type SkeletonProps = {
  /** Size and shape via classes, e.g. `h-4 w-32`. */
  className?: string;
  /** Corner radius. Default `sm`. */
  rounded?: 'xs' | 'sm' | 'md' | 'full';
  style?: CSSProperties;
};

const ROUNDED = { xs: 'rounded-xs', sm: 'rounded-sm', md: 'rounded', full: 'rounded-full' };

/** One shimmering placeholder block. Decorative (`aria-hidden`). */
export function Skeleton({ className, rounded = 'sm', style }: SkeletonProps) {
  return <div aria-hidden className={cx('skeleton', ROUNDED[rounded], className)} style={style} />;
}

/** Wraps skeletons in a polite live status with a screen-reader label. */
function Loading({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

const WIDTHS = ['92%', '78%', '85%', '64%', '88%', '70%'];

/** A few lines of text placeholder. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden className={cx('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          className="h-3"
          style={{ width: i === lines - 1 ? '55%' : WIDTHS[i % WIDTHS.length] }}
        />
      ))}
    </div>
  );
}

export type SkeletonRowsProps = {
  /** Number of rows. Default 5. */
  rows?: number;
  /** Screen-reader text. Default "Loading…". */
  label?: string;
  /** Show a square tile at the start of each row. Default true. */
  withTile?: boolean;
  className?: string;
};

/** Loading state for a list of dense rows (matches, members, games). */
export function SkeletonRows({
  rows = 5,
  label = 'Loading…',
  withTile = true,
  className,
}: SkeletonRowsProps) {
  return (
    <Loading label={label} className={cx('flex flex-col gap-2', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex items-center gap-4 rounded border border-subtle bg-surface-raised p-3"
        >
          {withTile ? <Skeleton className="h-12 w-9 shrink-0" /> : null}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4" style={{ width: WIDTHS[i % WIDTHS.length] }} />
          </div>
          <Skeleton className="hidden h-10 w-10 shrink-0 sm:block" rounded="full" />
        </div>
      ))}
    </Loading>
  );
}

export type SkeletonCardProps = {
  /** Screen-reader text. Default "Loading…". */
  label?: string;
  /** Text lines in the body. Default 3. */
  lines?: number;
  className?: string;
};

/** Loading state for one card (title + a few lines). */
export function SkeletonCard({ label = 'Loading…', lines = 3, className }: SkeletonCardProps) {
  return (
    <Loading
      label={label}
      className={cx('rounded border border-subtle bg-surface-raised p-4 sm:p-5', className)}
    >
      <Skeleton className="mb-4 h-4 w-40" />
      <SkeletonText lines={lines} />
    </Loading>
  );
}

/** Loading state for a row of `StatTile`s. */
export function SkeletonStats({
  count = 4,
  label = 'Loading…',
  className,
}: {
  count?: number;
  label?: string;
  className?: string;
}) {
  return (
    <Loading
      label={label}
      className={cx('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4', className)}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden className="rounded border border-subtle bg-surface-raised p-4">
          <Skeleton className="h-7 w-16" />
          <Skeleton className="mt-2 h-3 w-20" />
        </div>
      ))}
    </Loading>
  );
}

/**
 * Whole-page placeholder: header, stat strip and rows. Used while the
 * session is being restored.
 */
export function SkeletonPage({ label = 'Loading…' }: { label?: string }) {
  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 sm:px-6">
      <Loading label={label}>
        <div aria-hidden className="mb-8 flex items-center gap-4">
          <Skeleton className="h-12 w-12" rounded="md" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-56" />
          </div>
        </div>
        <div aria-hidden className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" rounded="md" />
          ))}
        </div>
        <div aria-hidden className="flex flex-col gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-16" rounded="md" />
          ))}
        </div>
      </Loading>
    </main>
  );
}
