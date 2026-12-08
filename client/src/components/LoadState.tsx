import type { ReactNode } from 'react';
import { EmptyState } from './ui/EmptyState.tsx';
import { ErrorNotice as UiErrorNotice } from './ui/ErrorNotice.tsx';
import { SkeletonRows } from './ui/Skeleton.tsx';

/*
 * Legacy load-state helpers, kept so pages that have not moved to the UI kit
 * yet still build. They delegate to `components/ui`: loading is a skeleton,
 * empty is an `EmptyState`, error is the UI kit's `ErrorNotice`.
 */

/** Loading placeholder (skeleton rows; `label` is read to screen readers). */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <SkeletonRows rows={3} label={label} />;
}

/** Empty data view with the given sentence. */
export function Empty({ children }: { children: ReactNode }) {
  return <EmptyState>{children}</EmptyState>;
}

/** Error message with an optional "Try again" button. */
export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return <UiErrorNotice error={error} onRetry={onRetry} />;
}
