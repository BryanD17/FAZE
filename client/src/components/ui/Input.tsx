import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

/**
 * Base look of every text control: sunken well, `strong` border (3.35 : 1 on
 * sunken), 40 px tall, accent ring on focus, danger border when invalid.
 */
export const controlClass =
  'w-full rounded-sm border border-strong bg-surface-sunken px-3 text-base text-content-primary ' +
  'placeholder:text-content-faint transition-colors hover:border-content-faint ' +
  'focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-0 ' +
  'disabled:cursor-not-allowed disabled:opacity-60 ' +
  'aria-[invalid=true]:border-danger';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** Marks the control invalid (`aria-invalid`, danger border). */
  invalid?: boolean;
  /** Icon inside the left edge (e.g. `search`). Decorative. */
  leadingIcon?: IconName;
  /** Content inside the right edge, e.g. a show/hide password button. */
  trailing?: ReactNode;
  /** Classes for the wrapper `div` (the `className` goes on the `input`). */
  wrapperClassName?: string;
};

/** Single-line text input. Pair with `Field` for the label, hint and error. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, leadingIcon, trailing, wrapperClassName, className, ...rest },
  ref,
) {
  const input = (
    <input
      {...rest}
      ref={ref}
      aria-invalid={invalid || rest['aria-invalid'] || undefined}
      className={cx(
        controlClass,
        'min-h-10 py-2',
        leadingIcon && 'pl-9',
        trailing ? 'pr-11' : undefined,
        className,
      )}
    />
  );
  if (!leadingIcon && !trailing) return input;
  return (
    <div className={cx('relative', wrapperClassName)}>
      {leadingIcon ? (
        <Icon
          name={leadingIcon}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-content-faint"
        />
      ) : null}
      {input}
      {trailing ? (
        <div className="absolute inset-y-0 right-0 flex items-center pr-1">{trailing}</div>
      ) : null}
    </div>
  );
});

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  /** Marks the control invalid (`aria-invalid`, danger border). */
  invalid?: boolean;
  /** Classes for the wrapper `div` (the `className` goes on the `select`). */
  wrapperClassName?: string;
};

/** Native select with the app's control look and a chevron. Children are `<option>`s. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { invalid, wrapperClassName, className, children, ...rest },
  ref,
) {
  return (
    <div className={cx('relative', wrapperClassName)}>
      <select
        {...rest}
        ref={ref}
        aria-invalid={invalid || rest['aria-invalid'] || undefined}
        className={cx(controlClass, 'min-h-10 cursor-pointer appearance-none py-2 pr-9', className)}
      >
        {children}
      </select>
      <Icon
        name="chevron-down"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-content-muted"
      />
    </div>
  );
});

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Marks the control invalid (`aria-invalid`, danger border). */
  invalid?: boolean;
};

/** Multi-line text input. Default 3 rows, vertical resize only. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid, className, rows = 3, ...rest },
  ref,
) {
  return (
    <textarea
      {...rest}
      ref={ref}
      rows={rows}
      aria-invalid={invalid || rest['aria-invalid'] || undefined}
      className={cx(controlClass, 'resize-y py-2', className)}
    />
  );
});
