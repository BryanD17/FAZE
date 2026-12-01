import { Link } from 'react-router-dom';
import { GameInitial } from '../components/GroupCard.tsx';
import { useAuth } from '../lib/auth.tsx';
import { ScoreBreakdown } from './Matches.tsx';

const primaryLink =
  'inline-block rounded-sm bg-accent px-6 py-3 font-medium text-content-primary hover:bg-accent-hover';
const secondaryLink =
  'inline-block rounded-sm border border-subtle px-6 py-3 font-medium text-content-muted hover:bg-surface-overlay hover:text-content-primary';

const STEPS = [
  {
    title: 'Tell us how you play',
    body: 'Your games, your region, and the hours you are free each week, in your own time zone.',
  },
  {
    title: 'Get groups ranked for you',
    body: 'Every open group gets a score out of 100: 50 for your game, 20 for your region, 30 for shared free time.',
  },
  {
    title: 'Join, chat and play',
    body: 'Join a group, talk to its members, schedule a session and rate your teammates afterwards.',
  },
] as const;

/** A sample match card, so a visitor sees what FAZE gives them before signing up. */
const SAMPLE = { score: 94, sameGame: true, sameRegion: true };

function SampleMatch() {
  return (
    <div
      aria-label="Example match"
      className="w-full max-w-md rounded border border-subtle bg-surface-raised p-5 text-left shadow-raised"
    >
      <p className="mb-3 text-xs uppercase tracking-[3px] text-content-faint">Example match</p>
      <div className="flex gap-4">
        <GameInitial title="Helldivers 2" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate text-sm text-content-muted">HELLDIVERS™ 2</p>
          <p className="truncate text-lg font-semibold">Evening drops, Difficulty 7+</p>
          <p className="text-sm text-content-muted">EU-West · 4 / 6 members</p>
          <p className="text-sm">
            <span className="font-semibold tabular-nums text-accent">94 / 100</span>
            <span className="text-content-muted"> · Same game, same region, 8 h in common</span>
          </p>
          <ScoreBreakdown match={SAMPLE} />
        </div>
      </div>
    </div>
  );
}

export function Home() {
  const { state } = useAuth();
  const signedIn = state.status === 'signedIn';

  return (
    <main>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <p className="text-sm uppercase tracking-[4px] text-accent">Find your group</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Play with people who share your game and your free time.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-content-muted">
            FAZE ranks open groups for you by the game you play, the region you are in and the hours
            you are both free, then lets you join, chat and schedule your next session.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {signedIn ? (
              <>
                <Link to="/matches" className={primaryLink}>
                  See your matches
                </Link>
                <Link to="/groups" className={secondaryLink}>
                  Browse groups
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className={primaryLink}>
                  Create an account
                </Link>
                <Link to="/login" className={secondaryLink}>
                  Log in
                </Link>
              </>
            )}
          </div>
          <p className="mt-6 text-sm text-content-faint">
            118,001 real Steam games · one SQL query ranks every group
          </p>
        </div>
        <div className="flex justify-center lg:justify-end">
          <SampleMatch />
        </div>
      </section>

      <section className="border-t border-subtle">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="font-display text-2xl font-bold">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded border border-subtle bg-surface-raised p-5">
                <p className="font-display text-3xl font-bold text-accent">{i + 1}</p>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-content-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
