import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

/** One breadcrumb step; the last one is the current page and is not a link. */
export type Crumb = { label: string; to?: string };

export type PageHeaderProps = {
  /** The page's single `h1`. */
  title: ReactNode;
  /** One-line summary under the title. */
  description?: ReactNode;
  /** Icon in a framed tile left of the title. */
  icon?: IconName;
  /** Custom leading visual instead of `icon` (e.g. a `GameTile`). */
  leading?: ReactNode;
  /** Trail above the title, e.g. `[{ label: 'Groups', to: '/groups' }, { label: 'Raid night' }]`. */
  breadcrumb?: Crumb[];
  /** Right-aligned actions (the page's primary button). Wraps under on phones. */
  actions?: ReactNode;
  /** Extra content under the description (chips, meta line). */
  children?: ReactNode;
  className?: string;
};

/** Page title block: breadcrumb, icon, `h1`, summary and actions. */
export function PageHeader({
  title,
  description,
  icon,
  leading,
  breadcrumb,
  actions,
  children,
  className,
}: PageHeaderProps) {
  return (
    <header className={cx('mb-6 flex flex-col gap-4 sm:mb-8', className)}>
      {breadcrumb && breadcrumb.length > 0 ? (
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-content-muted">
            {breadcrumb.map((crumb, i) => {
              const last = i === breadcrumb.length - 1;
              return (
                <li key={`${crumb.label}-${i}`} className="flex min-w-0 items-center gap-1">
                  {crumb.to && !last ? (
                    <Link
                      to={crumb.to}
                      className="-my-2.5 inline-block rounded-xs py-2.5 hover:text-content-primary hover:underline"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={last ? 'page' : undefined}
                      className={cx('truncate', last && 'text-content-primary')}
                    >
                      {crumb.label}
                    </span>
                  )}
                  {!last ? (
                    <Icon name="chevron-right" size={12} className="text-content-faint" />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </nav>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {leading ??
            (icon ? (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-subtle bg-surface-raised text-accent">
                <Icon name={icon} size={22} />
              </span>
            ) : null)}
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold sm:text-3xl">{title}</h1>
            {description ? (
              <p className="mt-1 max-w-2xl text-base text-content-muted sm:text-lg">
                {description}
              </p>
            ) : null}
            {children ? <div className="mt-3">{children}</div> : null}
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
