import { NavLink } from 'react-router-dom';
import { useAuth } from '../../lib/auth.tsx';
import { LinkButton } from '../ui/Button.tsx';
import { cx } from '../ui/cx.ts';
import { Icon } from '../ui/Icon.tsx';
import { Skeleton } from '../ui/Skeleton.tsx';
import { APP_NAV } from './nav.ts';
import { UserMenu } from './UserMenu.tsx';
import { Wordmark } from './Wordmark.tsx';

/**
 * Sticky top bar: wordmark, the app tabs (from `sm` up, signed in) with an
 * active underline, and the user menu, or Log in / Sign up for visitors.
 */
export function TopBar() {
  const { state, logout } = useAuth();
  const signedIn = state.status === 'signedIn';

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-surface-sunken/90 backdrop-blur supports-[backdrop-filter]:bg-surface-sunken/75">
      <div className="mx-auto flex h-14 w-full max-w-content items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Wordmark />

        {signedIn ? (
          <nav aria-label="Main" className="hidden h-full sm:flex">
            <ul className="flex h-full items-stretch gap-1">
              {APP_NAV.map((item) => (
                <li key={item.to} className="flex">
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cx(
                        'group relative flex items-center gap-2 rounded-sm px-3 text-base font-medium transition-colors',
                        isActive
                          ? 'text-content-primary'
                          : 'text-content-muted hover:text-content-primary',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          name={item.icon}
                          className={cx(
                            'transition-colors',
                            isActive
                              ? 'text-accent'
                              : 'text-content-faint group-hover:text-content-muted',
                          )}
                        />
                        {item.label}
                        <span
                          aria-hidden
                          className={cx(
                            'absolute inset-x-2 bottom-0 h-0.5 rounded-full transition-opacity',
                            isActive ? 'bg-accent opacity-100' : 'opacity-0',
                          )}
                        />
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="ml-auto flex items-center gap-2">
          {state.status === 'loading' ? (
            <Skeleton className="h-8 w-8" rounded="full" />
          ) : state.status === 'signedIn' ? (
            <UserMenu
              displayName={state.user.displayName}
              email={state.user.email}
              // A full load of the home page, even if the server call fails: it also
              // drops every cached screen of the signed-out player.
              onLogout={() =>
                void logout()
                  .catch(() => {})
                  .finally(() => window.location.replace('/'))
              }
            />
          ) : (
            <>
              <LinkButton to="/login" variant="ghost" size="sm">
                Log in
              </LinkButton>
              <LinkButton to="/register" variant="primary" size="sm">
                Sign up
              </LinkButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
