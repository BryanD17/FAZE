import { Card, CardHeader, cx, Icon } from '../ui/index.ts';

export type StrengthStep = {
  /** Short label, e.g. "Region set". */
  label: string;
  /** Whether this step is done. */
  done: boolean;
  /** Id of the section to jump to. */
  target: string;
};

/**
 * Rail card: a segmented meter and a checklist; each step links to the
 * section that fixes it. Computed by the page from the current form.
 */
export function ProfileStrength({ steps }: { steps: StrengthStep[] }) {
  const done = steps.filter((s) => s.done).length;
  const total = steps.length;
  const complete = done === total;

  return (
    <Card as="section" aria-labelledby="profile-strength-title">
      <CardHeader
        title="Profile strength"
        titleId="profile-strength-title"
        icon="trophy"
        actions={
          <span
            className={cx(
              'text-lg font-bold tabular-nums',
              complete ? 'text-success' : 'text-content-primary',
            )}
          >
            {done}
            <span className="text-sm font-medium text-content-muted"> / {total}</span>
          </span>
        }
      />
      <div
        role="meter"
        aria-label="Profile strength"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${done} of ${total} steps done`}
        className="mb-1 flex gap-1"
      >
        {steps.map((s, i) => (
          <span
            key={s.target}
            className={cx(
              'h-1.5 flex-1 rounded-full',
              i < done ? (complete ? 'bg-success' : 'bg-accent') : 'bg-surface-overlay',
            )}
          />
        ))}
      </div>
      <p className="mb-3 text-xs text-content-muted">
        {complete
          ? 'All set. Your matches use every signal.'
          : 'Each step makes your match scores more accurate.'}
      </p>
      <ul className="-mx-2 flex flex-col">
        {steps.map((s) => (
          <li key={s.target}>
            <a
              href={`#${s.target}`}
              className="flex min-h-10 items-center gap-2.5 rounded-sm px-2 text-sm transition-colors hover:bg-surface-overlay"
            >
              {s.done ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success/15 text-success">
                  <Icon name="check" size={13} />
                </span>
              ) : (
                <span
                  aria-hidden
                  className="h-5 w-5 rounded-full border border-dashed border-strong"
                />
              )}
              <span
                className={cx('flex-1', s.done ? 'text-content-muted' : 'text-content-primary')}
              >
                {s.label}
                <span className="sr-only">{s.done ? ' (done)' : ' (to do)'}</span>
              </span>
              <Icon name="chevron-right" size={14} className="text-content-muted" />
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
}
