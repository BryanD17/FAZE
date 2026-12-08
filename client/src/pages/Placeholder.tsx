import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.tsx';

export function NotFoundPage() {
  const { state } = useAuth();
  const signedIn = state.status === 'signedIn';
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 text-content-muted">
        There is nothing at this address. It may have been a mistyped link.
      </p>
      <p className="mt-6">
        <Link to={signedIn ? '/matches' : '/'} className="text-accent hover:text-accent-hover">
          {signedIn ? 'Go to your matches' : 'Go to the home page'}
        </Link>
      </p>
    </main>
  );
}
