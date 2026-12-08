import type { IconName } from '../ui/Icon.tsx';

/** One app section in the top bar and the phone tab bar. */
export type NavItem = { to: string; label: string; icon: IconName };

/** Signed-in app sections, in tab order. */
export const APP_NAV: readonly NavItem[] = [
  { to: '/matches', label: 'Matches', icon: 'target' },
  { to: '/groups', label: 'Groups', icon: 'users' },
  { to: '/profile', label: 'Profile', icon: 'user' },
  { to: '/stats', label: 'Stats', icon: 'chart' },
];

/** Public source repository, linked from the footer. */
export const REPO_URL = 'https://github.com/BryanD17/FAZE';
