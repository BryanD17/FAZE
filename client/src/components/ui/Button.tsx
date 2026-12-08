import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

/** Options shared by `Button`, `LinkButton` and `buttonClasses`. */
export type ButtonStyleOptions = {
  /** Visual weight. One `primary` per view. Default `secondary`. */
  variant?: ButtonVariant;
  /** `md` is 40 px tall, `sm` 32 px (still 40 px on phones). Default `md`. */
  size?: ButtonSize;
  /** Stretch to the container's width. */
  fullWidth?: boolean;
  /** Square button for a lone icon (give it an `aria-label`). */
  iconOnly?: boolean;
};

const BASE =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium transition-colors ' +
  'disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:cursor-not-allowed aria-disabled:opacity-55';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-content-on-accent hover:bg-accent-hover active:bg-accent disabled:hover:bg-accent',
  secondary:
    'border border-subtle bg-surface-overlay text-content-primary hover:border-strong hover:bg-surface-highlight disabled:hover:bg-surface-overlay disabled:hover:border-subtle',
  ghost:
    'text-content-muted hover:bg-surface-overlay hover:text-content-primary disabled:hover:bg-transparent',
  danger: 'bg-danger text-surface-sunken hover:bg-danger/90 disabled:hover:bg-danger',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-10 px-4 text-base',
  sm: 'min-h-10 px-3 text-sm sm:min-h-8',
};

const ICON_ONLY: Record<ButtonSize, string> = {
  md: 'min-h-10 min-w-10 px-0 text-base',
  sm: 'min-h-10 min-w-10 px-0 text-sm sm:min-h-8 sm:min-w-8',
};

/** Class string for button-looking elements (use when neither component fits). */
export function buttonClasses({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  iconOnly = false,
}: ButtonStyleOptions = {}): string {
  return cx(
    BASE,
    VARIANTS[variant],
    iconOnly ? ICON_ONLY[size] : SIZES[size],
    fullWidth && 'w-full',
  );
}

/** Small spinning ring used for busy buttons. Decorative. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        'inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent',
        className,
      )}
    />
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonStyleOptions & {
    /** Shows a spinner, sets `aria-busy` and disables the button. */
    busy?: boolean;
    /** Text shown while busy (e.g. "Saving…"). Defaults to the children. */
    busyLabel?: ReactNode;
    /** Icon before the label. */
    leadingIcon?: IconName;
    /** Icon after the label. */
    trailingIcon?: IconName;
  };

/**
 * The app's button. `type` defaults to "button". While `busy` it is disabled
 * and shows a spinner plus `busyLabel`.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant,
    size,
    fullWidth,
    iconOnly,
    busy = false,
    busyLabel,
    leadingIcon,
    trailingIcon,
    disabled,
    className,
    children,
    type = 'button',
    ...rest
  },
  ref,
) {
  const iconSize = size === 'sm' ? 14 : 16;
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cx(buttonClasses({ variant, size, fullWidth, iconOnly }), className)}
      {...rest}
    >
      {busy ? <Spinner /> : leadingIcon ? <Icon name={leadingIcon} size={iconSize} /> : null}
      {busy && busyLabel !== undefined ? busyLabel : children}
      {trailingIcon && !busy ? <Icon name={trailingIcon} size={iconSize} /> : null}
    </button>
  );
});

export type LinkButtonProps = LinkProps &
  ButtonStyleOptions & {
    leadingIcon?: IconName;
    trailingIcon?: IconName;
  };

/** A react-router `Link` that looks like a `Button`. */
export const LinkButton = forwardRef<HTMLAnchorElement, LinkButtonProps>(function LinkButton(
  { variant, size, fullWidth, iconOnly, leadingIcon, trailingIcon, className, children, ...rest },
  ref,
) {
  const iconSize = size === 'sm' ? 14 : 16;
  return (
    <Link
      ref={ref}
      className={cx(buttonClasses({ variant, size, fullWidth, iconOnly }), className)}
      {...rest}
    >
      {leadingIcon ? <Icon name={leadingIcon} size={iconSize} /> : null}
      {children}
      {trailingIcon ? <Icon name={trailingIcon} size={iconSize} /> : null}
    </Link>
  );
});
