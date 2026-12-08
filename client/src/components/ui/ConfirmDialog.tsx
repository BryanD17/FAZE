import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from './Button.tsx';
import { Dialog } from './Dialog.tsx';
import { Icon } from './Icon.tsx';

export type ConfirmDialogProps = {
  /** Whether the dialog is shown. */
  open: boolean;
  /** Called on Cancel, Escape and backdrop click (ignored while busy). */
  onClose: () => void;
  /**
   * Called on the confirm button. If it returns a promise, the dialog shows
   * a busy state until it settles. The caller closes the dialog (or
   * navigates away) on success.
   */
  onConfirm: () => void | Promise<void>;
  /** Question as the title, e.g. "Close this group?". */
  title: ReactNode;
  /** The consequence, in one or two plain sentences. */
  children: ReactNode;
  /** Confirm button text, e.g. "Close group". */
  confirmLabel: string;
  /** Confirm button text while busy. Default: `confirmLabel`. */
  busyLabel?: string;
  /** Cancel button text. Default "Cancel". */
  cancelLabel?: string;
  /** `danger` (default) for destructive actions, `primary` otherwise. */
  tone?: 'danger' | 'primary';
  /** Force the busy state (when the caller tracks the request itself). */
  busy?: boolean;
  /** Error to show above the buttons, e.g. the API message. */
  error?: ReactNode;
};

/**
 * Confirmation for destructive actions. Focus starts on Cancel, so Enter
 * never destroys anything by accident.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel,
  busyLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy,
  error,
}: ConfirmDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!open) setPending(false);
  }, [open]);

  const isBusy = busy ?? pending;

  async function confirm() {
    const result = onConfirm();
    if (result && typeof (result as Promise<void>).then === 'function') {
      setPending(true);
      try {
        await result;
      } catch {
        // The caller reports the failure through `error`.
      } finally {
        if (alive.current) {
          setPending(false);
          // The busy buttons were disabled, which drops focus; put it back.
          requestAnimationFrame(() => cancel.current?.focus());
        }
      }
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      initialFocusRef={cancel}
      dismissible={!isBusy}
      footer={
        <>
          <Button ref={cancel} variant="ghost" disabled={isBusy} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            busy={isBusy}
            busyLabel={busyLabel ?? confirmLabel}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-content-muted">{children}</div>
      {error ? (
        <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm text-danger">
          <Icon name="alert" size={14} className="mt-0.5" />
          <span>{error}</span>
        </p>
      ) : null}
    </Dialog>
  );
}
