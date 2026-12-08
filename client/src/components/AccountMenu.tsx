import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../lib/auth.tsx';
import { Avatar } from './ProfileCard.tsx';

const itemClass =
  'flex min-h-10 w-full items-center rounded-sm px-3 text-left text-content-primary hover:bg-surface-overlay focus-visible:bg-surface-overlay';

/**
 * Who is signed in, and Log out tucked one step away from the page links.
 * A disclosure, not an ARIA menu: a button that shows a short list of links,
 * so Tab, Enter and screen readers all work the way they do everywhere else.
 */
export function AccountMenu() {
  const { state, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Close when the page changes, so a link in the menu never leaves it hanging open.
  useEffect(() => setOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    }
    function onFocus(event: FocusEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
    };
  }, [open]);

  if (state.status !== 'signedIn') return null;
  const { user } = state;

  async function signOut() {
    setLeaving(true);
    try {
      await logout();
    } finally {
      setLeaving(false);
      navigate('/', { replace: true });
    }
  }

  return (
    <div ref={wrapper} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-10 items-center gap-2 rounded-sm py-1 pl-1 pr-2 text-content-muted hover:bg-surface-overlay hover:text-content-primary aria-expanded:bg-surface-overlay aria-expanded:text-content-primary"
      >
        <Avatar name={user.displayName} url={null} accent={null} size="h-8 w-8 text-sm" />
        <span className="hidden max-w-[10rem] truncate sm:inline">{user.displayName}</span>
        <span className="sr-only sm:hidden">{user.displayName}</span>
        <span className="sr-only">, account</span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          fill="none"
        >
          <path
            d="M4 6l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute right-0 top-full z-40 mt-2 w-64 rounded border border-subtle bg-surface-raised p-1.5 shadow-raised"
      >
        <div className="border-b border-subtle px-3 pb-2.5 pt-1.5">
          <p className="truncate font-medium text-content-primary">{user.displayName}</p>
          <p className="truncate text-sm text-content-faint">{user.email}</p>
        </div>
        <ul className="flex flex-col gap-0.5 py-1.5">
          <li>
            <Link to="/profile" className={itemClass}>
              Your profile
            </Link>
          </li>
          <li>
            <Link to="/profile?tab=display" className={itemClass}>
              Edit how others see you
            </Link>
          </li>
        </ul>
        <div className="border-t border-subtle pt-1.5">
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={leaving}
            className={`${itemClass} text-content-muted disabled:opacity-60`}
          >
            {leaving ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </div>
    </div>
  );
}
