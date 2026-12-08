import { useId, type ReactNode } from 'react';
import { cx } from './cx.ts';
import { Icon } from './Icon.tsx';

/** Props `Field` hands to a render-function child, to spread on the control. */
export type FieldControlProps = {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
};

export type FieldProps = {
  /** Visible label text. */
  label: ReactNode;
  /**
   * Id of the control, when `children` is a plain element. With a render
   * function child, leave it out: `Field` makes an id and passes it in.
   */
  htmlFor?: string;
  /** Help text under the control. */
  hint?: ReactNode;
  /** Error message; shown in danger colour and linked with `aria-describedby`. */
  error?: ReactNode;
  /** Adds a visual "Optional" marker after the label. */
  optional?: boolean;
  /** Right side of the label row (e.g. a "3 / 5" counter). */
  aside?: ReactNode;
  className?: string;
  /**
   * The control. Either an element (then pass `htmlFor` and wire
   * `aria-describedby` yourself) or a function receiving
   * `{ id, aria-describedby, aria-invalid }` to spread on the control.
   */
  children: ReactNode | ((control: FieldControlProps) => ReactNode);
};

/**
 * Label + control + hint + error. Prefer the render-function form, which
 * wires the label, hint and error to the control automatically:
 *
 *   <Field label="Email" error={errors.email}>
 *     {(p) => <Input {...p} type="email" value={v} onChange={…} />}
 *   </Field>
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  aside,
  className,
  children,
}: FieldProps) {
  const auto = useId();
  const id = htmlFor ?? `field-${auto}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-content-primary">
          {label}
          {optional ? (
            <span className="ml-1.5 font-normal text-content-faint">Optional</span>
          ) : null}
        </label>
        {aside ? <div className="text-xs text-content-muted">{aside}</div> : null}
      </div>
      {typeof children === 'function'
        ? children({
            id,
            'aria-describedby': describedBy,
            ...(error ? { 'aria-invalid': true as const } : {}),
          })
        : children}
      {hint ? (
        <p id={hintId} className="text-xs text-content-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-danger">
          <Icon name="alert" size={14} className="mt-0.5" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
