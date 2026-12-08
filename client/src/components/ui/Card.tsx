import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

const PADDING: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export type CardProps = HTMLAttributes<HTMLElement> & {
  /** Element to render. Default `div`. */
  as?: 'div' | 'section' | 'article' | 'li' | 'aside';
  /** Inner padding. Default `md`. */
  padding?: CardPadding;
  /** Adds a hover background, for cards that are wholly clickable. */
  interactive?: boolean;
};

/** Raised surface with a hairline border and 8 px radius. */
export function Card({
  as: Tag = 'div',
  padding = 'md',
  interactive = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={cx(
        'rounded border border-subtle bg-surface-raised',
        PADDING[padding],
        interactive && 'transition-colors hover:border-strong hover:bg-surface-overlay',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export type CardHeaderProps = {
  /** Card title. */
  title: ReactNode;
  /** Heading level for the title. Default `h2`. */
  titleAs?: 'h2' | 'h3' | 'h4';
  /** Id for the heading, e.g. to label a `section` with `aria-labelledby`. */
  titleId?: string;
  /** Optional icon before the title. */
  icon?: IconName;
  /** One line under the title. */
  description?: ReactNode;
  /** Right-aligned controls (a link or a small button). */
  actions?: ReactNode;
  className?: string;
};

/** Title row for a `Card`: icon, heading, optional description and actions. */
export function CardHeader({
  title,
  titleAs: Heading = 'h2',
  titleId,
  icon,
  description,
  actions,
  className,
}: CardHeaderProps) {
  return (
    <div className={cx('mb-4 flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <Heading id={titleId} className="flex items-center gap-2 text-lg font-semibold">
          {icon ? <Icon name={icon} size={18} className="text-content-muted" /> : null}
          {title}
        </Heading>
        {description ? <p className="mt-0.5 text-sm text-content-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
