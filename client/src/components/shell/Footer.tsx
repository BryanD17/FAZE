import { Link } from 'react-router-dom';
import { useAuth } from '../../lib/auth.tsx';
import { Icon } from '../ui/Icon.tsx';
import { REPO_URL } from './nav.ts';
import { Wordmark } from './Wordmark.tsx';

const linkClass =
  'inline-flex min-h-10 items-center gap-1.5 rounded-sm text-sm text-content-muted transition-colors hover:text-content-primary';

/** Quiet site footer: wordmark, course line, GitHub link and (signed in) Stats. */
export function Footer() {
  // /stats needs a login, so only offer it to signed-in people.
  const { state } = useAuth();
  return (
    <footer className="mt-auto border-t border-subtle bg-surface-sunken">
      <div className="mx-auto flex w-full max-w-content flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Wordmark size="sm" />
          <span aria-hidden className="h-4 w-px bg-subtle" />
          <p className="text-sm text-content-faint">CS 514 project</p>
        </div>
        <ul className="flex items-center gap-5">
          {state.status === 'signedIn' ? (
            <li>
              <Link to="/stats" className={linkClass}>
                <Icon name="chart" size={14} />
                Database stats
              </Link>
            </li>
          ) : null}
          <li>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
              <Icon name="github" size={14} />
              GitHub
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
