import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

export type EmptyStateProps = {
  /** Icon in the badge above the text. Default `sparkles`. */
  icon?: IconName;
  /** Optional short bold line. */
  title?: ReactNode;
  /** The one sentence explaining what is empty and what to do. */
  children: ReactNode;
  /** One action: a `Button` or `LinkButton`. */
  action?: ReactNode;
  /** Drop the dashed frame (when already inside a card). */
  bare?: boolean;
  className?: string;
};

/** Empty data view: icon, one sentence, one action. */
export function EmptyState({
  icon = 'sparkles',
  title,
  children,
  action,
  bare = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cx(
        'flex flex-col items-center gap-3 px-6 py-10 text-center',
        !bare && 'rounded border border-dashed border-subtle bg-surface-raised/50',
        className,
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-subtle bg-surface-overlay text-content-muted">
        <Icon name={icon} size={20} />
      </span>
      {title ? <p className="text-lg font-semibold">{title}</p> : null}
      <div className="max-w-md text-content-muted">{children}</div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
