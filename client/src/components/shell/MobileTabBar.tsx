import { NavLink } from 'react-router-dom';
import { cx } from '../ui/cx.ts';
import { Icon } from '../ui/Icon.tsx';
import { APP_NAV } from './nav.ts';

/**
 * Bottom tab bar for signed-in phones (< 640 px). Fixed, with safe-area
 * padding; the page adds matching bottom padding (see `App`).
 */
export function MobileTabBar() {
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-subtle bg-surface-sunken/95 backdrop-blur sm:hidden"
    >
      <ul className="grid grid-cols-4">
        {APP_NAV.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cx(
                  'relative flex h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
                  isActive ? 'text-content-primary' : 'text-content-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden
                    className={cx(
                      'absolute inset-x-6 top-0 h-0.5 rounded-full',
                      isActive ? 'bg-accent' : 'bg-transparent',
                    )}
                  />
                  <Icon
                    name={item.icon}
                    size={20}
                    className={isActive ? 'text-accent' : 'text-content-faint'}
                  />
                  {item.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
