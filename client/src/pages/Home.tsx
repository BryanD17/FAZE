import { ScoreExplainer, TierLegend } from '../components/home/ScoreExplainer.tsx';
import { SampleMatchCard } from '../components/home/SampleMatchCard.tsx';
import { Icon, LinkButton, StatTile, type IconName } from '../components/ui/index.ts';
import { useAuth } from '../lib/auth.tsx';

const STEPS: readonly { title: string; body: string; icon: IconName }[] = [
  {
    title: 'Tell us how you play',
    body: 'Your games, your region, and the hours you are free each week, in your own time zone.',
    icon: 'user',
  },
  {
    title: 'Get groups ranked for you',
    body: 'Every open group gets a score out of 100: 50 for your game, 20 for your region, 30 for shared free time.',
    icon: 'target',
  },
  {
    title: 'Join, chat and play',
    body: 'Join a group, talk to its members, schedule a session and rate your teammates afterwards.',
    icon: 'message',
  },
];

const STATS = [
  { value: '118,001', label: 'Steam games' },
  { value: '0–100', label: 'Match score' },
  { value: '3', label: 'Signals' },
] as const;

/** Big hero buttons: the kit's `md` size, a step taller for the landing page. */
const HERO_BUTTON = 'min-h-12 px-6 text-lg';

/** Primary + secondary calls to action; the targets depend on the auth state (as before). */
function CallsToAction({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
      {signedIn ? (
        <>
          <LinkButton
            to="/matches"
            variant="primary"
            trailingIcon="arrow-right"
            className={HERO_BUTTON}
          >
            See your matches
          </LinkButton>
          <LinkButton to="/groups" variant="secondary" className={HERO_BUTTON}>
            Browse groups
          </LinkButton>
        </>
      ) : (
        <>
          <LinkButton
            to="/register"
            variant="primary"
            trailingIcon="arrow-right"
            className={HERO_BUTTON}
          >
            Create an account
          </LinkButton>
          <LinkButton to="/login" variant="secondary" className={HERO_BUTTON}>
            Log in
          </LinkButton>
        </>
      )}
    </div>
  );
}

/** Small accent label above a section heading. */
function Eyebrow({ children }: { children: string }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{children}</p>
  );
}

export function Home() {
  const { state } = useAuth();
  const signedIn = state.status === 'signedIn';

  return (
    <main>
      {/* Hero */}
      <section aria-labelledby="home-title" className="wash overflow-hidden border-b border-subtle">
        <div className="mx-auto grid max-w-content items-center gap-14 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              <Icon name="crosshair" size={14} />
              Find your group
            </p>
            <h1
              id="home-title"
              className="mt-5 text-[34px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-5xl sm:leading-[1.05] lg:text-[56px]"
            >
              Play with people who share your game and{' '}
              <span className="text-accent">your free time.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-content-muted">
              FAZE ranks open groups for you by the game you play, the region you are in and the
              hours you are both free, then lets you join, chat and schedule your next session.
            </p>
            <div className="mt-8">
              <CallsToAction signedIn={signedIn} />
            </div>

            <ul className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-subtle border-y border-subtle py-4">
              {STATS.map((s, i) => (
                <li key={s.label} className={i === 0 ? 'pr-3' : 'px-3 sm:px-5'}>
                  <StatTile
                    bare
                    value={s.value}
                    label={s.label}
                    // Keep "118,001" whole on 360 px phones (the tile truncates).
                    className="max-[420px]:[&>p:first-child]:text-xl"
                  />
                </li>
              ))}
            </ul>
          </div>

          <div className="flex justify-center lg:justify-end">
            <SampleMatchCard />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-title" className="mx-auto max-w-content px-4 py-16 sm:px-6">
        <Eyebrow>Three steps</Eyebrow>
        <h2 id="how-title" className="mt-2 text-2xl font-bold sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="relative rounded-lg border border-subtle bg-surface-raised p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded border border-accent/30 bg-accent-soft text-accent">
                  <Icon name={step.icon} size={20} />
                </span>
                <span
                  aria-hidden
                  className="text-4xl font-bold tabular-nums leading-none text-content-primary/10"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold">
                <span className="sr-only">Step {i + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-1.5 text-content-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Score explainer + tier legend */}
      <section className="mx-auto grid max-w-content gap-4 px-4 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section aria-labelledby="score-title">
          <ScoreExplainer headingId="score-title" />
        </section>
        <section aria-labelledby="tiers-title">
          <TierLegend headingId="tiers-title" />
        </section>
      </section>

      {/* Closing call to action */}
      <section aria-labelledby="cta-title" className="mx-auto max-w-content px-4 pb-20 sm:px-6">
        <div className="wash relative overflow-hidden rounded-lg border border-subtle px-5 py-10 text-center sm:px-10 sm:py-14">
          <h2 id="cta-title" className="text-2xl font-bold sm:text-3xl">
            {signedIn ? 'Your next group is waiting.' : 'Ready to find your group?'}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-lg text-content-muted">
            {signedIn
              ? 'Check your ranked matches or browse every open group.'
              : 'Set up your profile in a minute and see your ranked matches right away.'}
          </p>
          <div className="mt-8 flex justify-center">
            <CallsToAction signedIn={signedIn} />
          </div>
        </div>
      </section>
    </main>
  );
}
