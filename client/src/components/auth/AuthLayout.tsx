import { forwardRef, useState, type ReactNode } from 'react';
import { Wordmark } from '../shell/Wordmark.tsx';
import { Icon, Input, cx, type InputProps } from '../ui/index.ts';

export type AuthLayoutProps = {
  /** The page's single h1 ("Log in", "Create an account"). */
  title: string;
  /** One line under the title. */
  description: ReactNode;
  /** The form. */
  children: ReactNode;
  /** Line under the card (e.g. a link to the other auth page). */
  footer: ReactNode;
};

/** Centred auth card on the washed background, with the wordmark above it. */
export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <main className="wash flex min-h-[calc(100svh-3.5rem-8.6rem)] justify-center sm:min-h-[calc(100svh-3.5rem-5.6rem)] px-4 py-10 sm:items-center sm:py-16">
      <div className="flex w-full max-w-[420px] flex-col items-center">
        <Wordmark className="mb-6 text-3xl" />
        <div className="w-full rounded-lg border border-subtle bg-surface-raised p-5 shadow-overlay sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 text-content-muted">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-content-muted">{footer}</p>
      </div>
    </main>
  );
}

export type FormAlertProps = {
  /** `error` is a danger alert (role="alert"); `info` a neutral notice (role="status"). */
  tone: 'error' | 'info';
  children: ReactNode;
  className?: string;
};

/** Inline message inside a form: the form-level error or a notice. */
export function FormAlert({ tone, children, className }: FormAlertProps) {
  const error = tone === 'error';
  return (
    <div
      role={error ? 'alert' : 'status'}
      className={cx(
        'flex items-start gap-2.5 rounded-sm border px-3 py-2.5 text-sm text-content-primary',
        error ? 'border-danger/40 bg-danger/10' : 'border-accent/30 bg-accent-soft',
        className,
      )}
    >
      <Icon
        name={error ? 'alert' : 'info'}
        size={16}
        className={cx('mt-px', error ? 'text-danger' : 'text-accent')}
      />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

/** `Input` for passwords with a show/hide toggle in the trailing slot. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'trailing'>>(
  function PasswordInput(props, ref) {
    const [visible, setVisible] = useState(false);
    return (
      <Input
        {...props}
        ref={ref}
        type={visible ? 'text' : 'password'}
        trailing={
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-sm text-content-muted transition-colors hover:text-content-primary focus-visible:ring-inset focus-visible:ring-offset-0"
          >
            <Icon name={visible ? 'eye-off' : 'eye'} size={18} />
          </button>
        }
      />
    );
  },
);
