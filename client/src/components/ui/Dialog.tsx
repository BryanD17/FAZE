import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button.tsx';
import { cx } from './cx.ts';
import { Icon } from './Icon.tsx';

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('inert') && el.getClientRects().length > 0,
  );
}

// Open dialogs, innermost last. Only the top one traps focus and handles keys,
// so a confirm dialog opened from inside another dialog works.
const stack: HTMLElement[] = [];

// Scroll lock is reference-counted so stacked dialogs restore it correctly.
let lockCount = 0;
let savedOverflow = '';
let savedPaddingRight = '';

function lockScroll() {
  if (lockCount === 0) {
    const body = document.body;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    savedOverflow = body.style.overflow;
    savedPaddingRight = body.style.paddingRight;
    body.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
  }
  lockCount++;
}

function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.body.style.overflow = savedOverflow;
    document.body.style.paddingRight = savedPaddingRight;
  }
}

export type DialogSize = 'sm' | 'md' | 'lg';

const SIZES: Record<DialogSize, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
};

export type DialogProps = {
  /** Whether the dialog is shown. */
  open: boolean;
  /** Called on Escape, backdrop click and the close button. */
  onClose: () => void;
  /** Heading; also the dialog's accessible name. */
  title: ReactNode;
  /** One line under the title; becomes the accessible description. */
  description?: ReactNode;
  /** Body. */
  children?: ReactNode;
  /** Action row at the bottom, right-aligned (put the primary action last). */
  footer?: ReactNode;
  /** Max width from `sm` up. Default `md`. Phones get a full-width sheet. */
  size?: DialogSize;
  /** Element to focus on open. Default: the first focusable in the body, else the panel. */
  initialFocusRef?: RefObject<HTMLElement>;
  /**
   * When false, Escape, the backdrop and the close button do nothing (use
   * while a request is running). Default true.
   */
  dismissible?: boolean;
  /** Extra classes for the panel. */
  className?: string;
};

/**
 * Modal dialog rendered in a portal: `role="dialog"` + `aria-modal`, focus
 * trapped inside, Escape and backdrop click close it, focus returns to the
 * element that opened it, and the page behind does not scroll.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  initialFocusRef,
  dismissible = true,
  className,
}: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pressStartedOnBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  // Keep the latest callbacks without re-running the open/close effect.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const self = panel.current;
    if (self) stack.push(self);
    lockScroll();

    // Focus after paint so the panel exists and autoFocus inside wins if set.
    const frame = requestAnimationFrame(() => {
      const root = panel.current;
      if (!root || root.contains(document.activeElement)) return;
      const target =
        initialFocusRef?.current ??
        (body.current ? focusables(body.current)[0] : undefined) ??
        root;
      target.focus();
    });

    // If focus escapes the dialog (a click on the backdrop, a programmatic
    // focus elsewhere), pull it back inside.
    function onFocusIn(event: FocusEvent) {
      const root = panel.current;
      if (!root || stack[stack.length - 1] !== root) return;
      if (event.target instanceof Node && !root.contains(event.target)) {
        (focusables(root)[0] ?? root).focus();
      }
    }
    document.addEventListener('focusin', onFocusIn);

    // If focus was lost to <body> (the focused control was removed or
    // disabled), keys no longer reach the panel. Handle them here so Escape
    // still closes and Tab comes back inside.
    function onDocumentKeyDown(event: globalThis.KeyboardEvent) {
      const root = panel.current;
      if (!root || stack[stack.length - 1] !== root) return;
      if (event.target instanceof Node && root.contains(event.target)) return;
      if (event.key === 'Escape') {
        if (dismissibleRef.current) onCloseRef.current();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        (focusables(root)[0] ?? root).focus();
      }
    }
    document.addEventListener('keydown', onDocumentKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('keydown', onDocumentKeyDown);
      if (self) {
        const index = stack.lastIndexOf(self);
        if (index >= 0) stack.splice(index, 1);
      }
      unlockScroll();
      // Return focus to whatever opened the dialog, if it is still on the page.
      if (opener && opener.isConnected) opener.focus();
    };
    // initialFocusRef is a ref object, read once on open.
  }, [open, initialFocusRef]);

  if (!open) return null;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Keys from a nested dialog bubble here through React; let it handle them.
    if (!panel.current || !panel.current.contains(event.target as Node)) return;
    if (event.key === 'Escape') {
      event.stopPropagation();
      if (dismissibleRef.current) onCloseRef.current();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = focusables(panel.current);
    if (items.length === 0) {
      event.preventDefault();
      panel.current.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel.current)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  function onBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    pressStartedOnBackdrop.current = event.target === event.currentTarget;
  }

  function onBackdropClick(event: MouseEvent<HTMLDivElement>) {
    // Only a press that starts and ends on the backdrop closes the dialog, so
    // selecting text inside and releasing outside does not.
    if (
      event.target === event.currentTarget &&
      pressStartedOnBackdrop.current &&
      dismissibleRef.current
    ) {
      onCloseRef.current();
    }
    pressStartedOnBackdrop.current = false;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-surface-sunken/75 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-6"
      onMouseDown={onBackdropMouseDown}
      onClick={onBackdropClick}
      onKeyDown={onKeyDown}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cx(
          'flex max-h-[92dvh] w-full flex-col rounded-t-lg border border-subtle bg-surface-raised shadow-overlay animate-dialog-in focus:outline-none sm:rounded-lg',
          SIZES[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-subtle px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-sm text-content-muted">
                {description}
              </p>
            ) : null}
          </div>
          {dismissible ? (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              aria-label="Close dialog"
              className="-mr-2 -mt-1"
              onClick={() => onCloseRef.current()}
            >
              <Icon name="x" size={18} />
            </Button>
          ) : null}
        </div>
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>
        {footer ? (
          <div className="flex flex-col-reverse gap-2 border-t border-subtle px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
