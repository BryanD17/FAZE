import type { ReactNode } from 'react';
import { messageOf } from '../../lib/api.ts';
import { Button } from './Button.tsx';
import { cx } from './cx.ts';
import { Icon } from './Icon.tsx';

export type ErrorNoticeProps = {
  /** The error; its message is shown (`messageOf`). */
  error: unknown;
  /** Shows a "Try again" button that calls this. */
  onRetry?: () => void;
  /** Optional bold line above the message. */
  title?: ReactNode;
  className?: string;
};

/** Error data view: message plus "Try again". Announced with `role="alert"`. */
export function ErrorNotice({ error, onRetry, title, className }: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      className={cx(
        'flex flex-wrap items-center gap-x-4 gap-y-3 rounded border border-danger/40 bg-danger/10 px-4 py-3',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon name="alert" size={18} className="mt-px text-danger" />
        <div className="min-w-0">
          {title ? <p className="font-medium text-content-primary">{title}</p> : null}
          <p className="break-words text-content-primary">{messageOf(error)}</p>
        </div>
      </div>
      {onRetry ? (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
