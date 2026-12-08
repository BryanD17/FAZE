import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Avatar } from '../ui/Avatar.tsx';
import { cx } from '../ui/cx.ts';
import { Icon } from '../ui/Icon.tsx';

export type UserMenuProps = {
  /** Signed-in person's display name. */
  displayName: string;
  /** Signed-in person's email, shown in the menu header. */
  email?: string;
  /** Called by "Log out". */
  onLogout: () => void;
};

const itemClass =
  'flex min-h-10 w-full items-center gap-2.5 rounded-sm px-2.5 text-left text-base text-content-muted transition-colors hover:bg-surface-overlay hover:text-content-primary';

/**
 * Avatar + name button that opens a small menu (disclosure pattern) with
 * Profile, Display, Stats and Log out. Closes on Escape, outside click, focus leaving and
 * navigation.
 */
export function UserMenu({ displayName, email, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const location = useLocation();

  // Close on navigation.
  useEffect(() => setOpen(false), [location.pathname, location.search]);

  // Close on a press outside.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (wrapper.current && !wrapper.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && wrapper.current && !wrapper.current.contains(next)) setOpen(false);
  }

  return (
    <div ref={wrapper} className="relative" onKeyDown={onKeyDown} onBlur={onBlur}>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account menu for ${displayName}`}
        onClick={() => setOpen((v) => !v)}
        className={cx(
          'flex min-h-10 items-center gap-2 rounded-sm py-1 pl-1 pr-2 transition-colors hover:bg-surface-overlay',
          open && 'bg-surface-overlay',
        )}
      >
        <Avatar name={displayName} size="sm" />
        <span className="hidden max-w-[10rem] truncate text-base font-medium text-content-primary lg:inline">
          {displayName}
        </span>
        <Icon
          name="chevron-down"
          size={14}
          className={cx('text-content-muted transition-transform', open && 'rotate-180')}
        />
      </button>

      {open ? (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-2 w-64 animate-menu-in rounded border border-subtle bg-surface-raised p-1.5 shadow-raised"
        >
          <div className="flex items-center gap-3 border-b border-subtle px-2.5 pb-3 pt-2">
            <Avatar name={displayName} size="md" />
            <div className="min-w-0">
              <p className="truncate font-medium text-content-primary">{displayName}</p>
              {email ? <p className="truncate text-sm text-content-muted">{email}</p> : null}
            </div>
          </div>
          <ul className="flex flex-col gap-0.5 pt-1.5">
            <li>
              <Link to="/profile" className={itemClass} onClick={() => setOpen(false)}>
                <Icon name="user" />
                Your profile
              </Link>
            </li>
            <li>
              <Link to="/profile?tab=display" className={itemClass} onClick={() => setOpen(false)}>
                <Icon name="edit" />
                Edit how others see you
              </Link>
            </li>
            <li>
              <Link to="/stats" className={itemClass} onClick={() => setOpen(false)}>
                <Icon name="chart" />
                Database stats
              </Link>
            </li>
            <li className="mt-1 border-t border-subtle pt-1">
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
              >
                <Icon name="logout" />
                Log out
              </button>
            </li>
          </ul>
        </div>
      ) : null}
    </div>
  );
}
