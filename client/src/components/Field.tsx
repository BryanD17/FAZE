import type { ReactNode } from 'react';
import type { ZodError } from 'zod';
import { buttonClasses } from './ui/Button.tsx';
import { Field as UiField } from './ui/Field.tsx';
import { controlClass } from './ui/Input.tsx';

/*
 * Legacy form helpers, kept so pages that have not moved to the UI kit yet
 * still build and pick up the new look. New code: use `Input`, `Select`,
 * `Textarea`, `Button` and `Field` from `components/ui`.
 */

/** Class string for a plain `<input>`, `<select>` or `<textarea>`. Prefer `Input`. */
export const inputClass = `${controlClass} min-h-10 py-2`;

/** Class string for a primary `<button>`. Prefer `<Button variant="primary">`. */
export const primaryButtonClass = buttonClasses({ variant: 'primary' });

/** Class string for a secondary `<button>`. Prefer `<Button variant="secondary" size="sm">`. */
export const secondaryButtonClass = buttonClasses({ variant: 'secondary', size: 'sm' });

/** Label + control + error. Delegates to the UI kit's `Field`. */
export function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <UiField label={label} htmlFor={htmlFor} error={error}>
      {children}
    </UiField>
  );
}

/** First Zod issue per top-level field, keyed by field name ("form" when there is no path). */
export function fieldErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    errors[key] ??= issue.message;
  }
  return errors;
}
