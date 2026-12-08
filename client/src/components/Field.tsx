import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import type { ZodError, ZodIssue } from 'zod';

const inputBase =
  'w-full rounded-sm border border-subtle px-3 py-2 text-content-primary placeholder:text-content-faint aria-[invalid=true]:border-danger';

/** A field on the page background. */
export const inputClass = `${inputBase} bg-surface-raised`;

/** A field inside a raised panel: one navy step darker, so it reads as a hole to type into. */
export const inputOnRaisedClass = `${inputBase} bg-surface`;

export const primaryButtonClass =
  'rounded-sm bg-accent px-5 py-2.5 font-medium text-content-primary hover:bg-accent-hover disabled:opacity-60';

export const secondaryButtonClass =
  'min-h-10 rounded-sm border border-subtle px-3 py-1.5 text-sm text-content-muted hover:bg-surface-overlay hover:text-content-primary disabled:opacity-60';

/** For actions that cannot be undone: coral text and border, never a fill. */
export const dangerButtonClass =
  'min-h-10 rounded-sm border border-danger/60 px-3 py-1.5 text-sm text-danger hover:bg-danger/10 disabled:opacity-60';

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const hintId = htmlFor && hint ? `${htmlFor}-hint` : undefined;
  const errorId = htmlFor && error ? `${htmlFor}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  // Tie the hint and the error to the control, so a screen reader reads them with it.
  const control =
    htmlFor && isValidElement(children)
      ? cloneElement(children as ReactElement<Record<string, unknown>>, {
          'aria-invalid': error ? true : undefined,
          'aria-describedby': describedBy,
        })
      : children;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {control}
      {hint && (
        <p id={hintId} className="text-sm text-content-faint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * A checkbox drawn as a toggle chip: a 40 px tall target instead of the
 * browser's 16 px box, still a real checkbox for keyboards and screen readers.
 */
export function ChipCheckbox({
  checked,
  disabled,
  onChange,
  children,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label
      className={`relative inline-flex min-h-10 cursor-pointer items-center rounded-sm border px-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface ${
        checked
          ? 'border-accent bg-accent-muted text-content-primary'
          : 'border-subtle text-content-muted hover:bg-surface-overlay hover:text-content-primary'
      } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      {checked && (
        <svg aria-hidden viewBox="0 0 16 16" className="mr-1.5 h-3.5 w-3.5" fill="none">
          <path
            d="M3 8.5l3 3 7-7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {children}
    </label>
  );
}

/** Plain-language messages for the fields whose schema wording is too technical. */
const FIELD_MESSAGES: Record<string, string> = {
  gameId: 'Choose a game.',
  regionId: 'Choose a region.',
  languageId: 'Choose a language.',
  platformIds: 'Pick at least one platform.',
  maxMembers: 'Choose how many players the group can hold.',
};

function friendly(issue: ZodIssue): string {
  const key = String(issue.path[0] ?? '');
  if (FIELD_MESSAGES[key]) return FIELD_MESSAGES[key];
  if (issue.code === 'invalid_type' && issue.received === 'undefined') return 'This is required.';
  if (issue.code === 'too_small' && issue.type === 'string') {
    return Number(issue.minimum) <= 1
      ? 'This is required.'
      : `Use at least ${String(issue.minimum)} characters.`;
  }
  if (issue.code === 'too_big' && issue.type === 'string') {
    return `Use ${String(issue.maximum)} characters or fewer.`;
  }
  return issue.message;
}

export function fieldErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    errors[key] ??= friendly(issue);
  }
  return errors;
}

/** After a failed submit, move focus to the first field marked invalid. */
export function focusFirstInvalid() {
  // After React has drawn the error messages (a timeout, so it also runs in a background tab).
  setTimeout(() => {
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, 0);
}
