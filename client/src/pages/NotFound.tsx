import { useLocation } from 'react-router-dom';
import { LinkButton } from '../components/ui/Button.tsx';
import { Icon } from '../components/ui/Icon.tsx';
import { useAuth } from '../lib/auth.tsx';

/** Styled 404 for any unknown route. */
export function NotFound() {
  const { state } = useAuth();
  const { pathname } = useLocation();
  const signedIn = state.status === 'signedIn';

  return (
    <main className="wash flex min-h-[72vh] items-center justify-center px-4 py-16">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-lg border border-subtle bg-surface-raised text-accent">
          <Icon name="crosshair" size={26} />
        </span>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">Error 404</p>
        <h1 className="mt-2 text-3xl font-bold">Page not found</h1>
        <p className="mt-3 text-lg text-content-muted">
          Nothing lives at{' '}
          <span className="break-all font-medium text-content-primary">{pathname}</span>. It may
          have moved, or the link is mistyped.
        </p>
        <div className="mt-8">
          {signedIn ? (
            <LinkButton to="/matches" variant="primary" leadingIcon="target">
              Go to your matches
            </LinkButton>
          ) : (
            <LinkButton to="/" variant="primary" leadingIcon="home">
              Back to home
            </LinkButton>
          )}
        </div>
      </div>
    </main>
  );
}
