import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

export type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> & {
  /** Whether the chip is on. Rendered as `aria-pressed`. */
  selected: boolean;
  /** Optional leading icon. When selected and no icon is given, a check mark shows. */
  icon?: IconName;
};

/**
 * Toggle chip (`aria-pressed`) for multi-select filters such as platforms and
 * play style. 40 px tall on phones, 32 px from `sm` up.
 */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { selected, icon, className, children, type = 'button', ...rest },
  ref,
) {
  const shown: IconName | undefined = icon ?? (selected ? 'check' : undefined);
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={cx(
        'inline-flex min-h-10 select-none items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors sm:min-h-8',
        'disabled:cursor-not-allowed disabled:opacity-50',
        selected
          ? 'border-accent/60 bg-accent-soft text-content-primary hover:bg-accent/25'
          : 'border-subtle bg-surface-sunken text-content-muted hover:border-strong hover:text-content-primary',
        className,
      )}
      {...rest}
    >
      {shown ? (
        <Icon name={shown} size={14} className={selected ? 'text-accent' : undefined} />
      ) : null}
      {children}
    </button>
  );
});
