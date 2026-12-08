import { Link } from 'react-router-dom';
import { cx } from '../ui/cx.ts';

/** The FAZE wordmark (FA, violet Z, E) linking home. Space Grotesk 700. */
export function Wordmark({ size = 'md', className }: { size?: 'sm' | 'md'; className?: string }) {
  return (
    <Link
      to="/"
      aria-label="FAZE home"
      className={cx(
        'inline-flex min-h-10 items-center rounded-sm font-brand font-bold leading-none tracking-tight text-content-primary',
        size === 'md' ? 'text-2xl' : 'text-lg',
        className,
      )}
    >
      FA<span className="text-accent">Z</span>E
    </Link>
  );
}
