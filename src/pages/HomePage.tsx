import { Link } from 'react-router'
import { BrainIcon, CheckIcon, TargetIcon } from '../assets/icons/index'
import HeroForecast from '../components/home/HeroForecast'
import HowItWorks from '../components/home/HowItWorks'
import Screenshot from '../components/home/Screenshot'
import { SCREENS } from '../components/home/screens'
import { useAccount } from '../hooks/useAccount'
import { useCompetitionScope } from '../hooks/queries'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const PRINCIPLES = [
  {
    icon: TargetIcon,
    title: 'Confidence, with its reasons',
    body: 'Each prediction is graded high, medium or low, and says why: an unrated club or a fallback model pulls the grade down however lopsided the numbers look.',
  },
  {
    icon: BrainIcon,
    title: 'The working, not just the answer',
    body: 'Open any fixture to see expected goals, the scoreline grid, and the factors that pushed each club’s goal rate up or down.',
  },
  {
    icon: CheckIcon,
    title: 'Read-only by design',
    body: 'StatPitch publishes numbers and keeps score. It never places, brokers or takes a bet, and it holds no money.',
  },
]

const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-[filter,transform] duration-200 hover:brightness-110 active:scale-[0.98]'
const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition-colors duration-200 hover:bg-secondary'

function HomePage() {
  useDocumentTitle('Football predictions you can check')
  const { counts } = useCompetitionScope()
  const { isSignedIn } = useAccount()

  return (
    <div className={'overflow-x-clip'}>
      {/* Hero */}
      <section
        className={
          'measure grid items-center gap-16 pt-16 pb-20 lg:grid-cols-[1.15fr_1fr] lg:pt-24'
        }
      >
        <div className={'flex flex-col gap-6'}>
          <h1
            className={
              'animate-rise text-[clamp(2.6rem,6.4vw,4.5rem)] leading-[0.98] font-bold tracking-[-0.035em] text-balance'
            }
          >
            Every fixture forecast. Every pick on the record.
          </h1>
          <p
            className={
              'animate-rise delay-var max-w-[34rem] text-lg leading-relaxed text-ink-muted'
            }
            style={{ '--delay': '80ms' } as React.CSSProperties}
          >
            StatPitch rates every club, forecasts each match across{' '}
            <span className={'numeric text-ink'}>{counts.total}</span> competitions, and checks its
            numbers against the bookmakers’ prices. When a price looks wrong it says so, and keeps
            the result, win or lose.
          </p>
          <div
            className={'animate-rise delay-var flex flex-wrap gap-3'}
            style={{ '--delay': '160ms' } as React.CSSProperties}
          >
            <Link to={'/predictions'} className={primaryButton}>
              See today’s predictions
            </Link>
            <a href={'#how-it-works'} className={secondaryButton}>
              How it works
            </a>
          </div>
        </div>

        <div className={'mx-auto w-full max-w-md lg:max-w-none'}>
          <HeroForecast />
        </div>
      </section>

      {/* The product, whole */}
      <section aria-label={'The predictions page'} className={'measure pb-28'}>
        <div className={'relative'}>
          <Screenshot {...SCREENS.overview} eager />
          {/* Fade the long page out rather than cropping it mid-card. */}
          <div
            aria-hidden
            className={
              'pointer-events-none absolute inset-x-0 bottom-0 h-1/3 rounded-b-xl bg-linear-to-t from-background to-transparent'
            }
          />
        </div>
        <p className={'mt-4 max-w-2xl text-sm text-ink-subtle'}>
          Every fixture in the three-day window, grouped by competition. Each card carries the
          split, the confidence grade and, where there is one, the value pick.
        </p>
      </section>

      {/* How it works */}
      <section id={'how-it-works'} className={'measure scroll-mt-24 pb-28'}>
        <div className={'mb-12 flex max-w-2xl flex-col gap-3'}>
          <h2 className={'text-2xl font-bold tracking-tight'}>How a prediction is made</h2>
          <p className={'text-base text-ink-muted'}>
            Four steps, run fresh for every fixture. Each one leaves something you can open and read
            in the app.
          </p>
        </div>
        <HowItWorks />
      </section>

      {/* Principles */}
      <section className={'measure pb-28'}>
        <h2 className={'mb-10 max-w-2xl text-2xl font-bold tracking-tight'}>Built to be checked</h2>
        <ul className={'grid gap-10 md:grid-cols-3 md:gap-8'}>
          {PRINCIPLES.map(({ icon: Icon, title, body }) => (
            <li key={title} className={'flex flex-col gap-3 border-t border-line pt-6'}>
              <span
                className={
                  'flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary'
                }
              >
                <Icon className={'h-5 w-5'} />
              </span>
              <h3 className={'text-base font-semibold'}>{title}</h3>
              <p className={'text-sm text-ink-muted'}>{body}</p>
            </li>
          ))}
        </ul>
        <p className={'mt-10 max-w-2xl text-sm text-ink-subtle'}>
          Of the <span className={'numeric text-ink-muted'}>{counts.total}</span> competitions
          covered, <span className={'numeric text-ink-muted'}>{counts.priced}</span> are priced
          against a bookmaker market and{' '}
          <span className={'numeric text-ink-muted'}>{counts.stakeable}</span> can produce a pick.
          The rest are predicted in full, and say so.
        </p>
      </section>

      {/* Start */}
      <section className={'measure'}>
        <div
          className={
            'relative overflow-hidden rounded-2xl border border-line bg-card px-6 py-12 sm:px-12'
          }
        >
          <svg
            aria-hidden='true'
            viewBox='0 0 200 200'
            className={'pointer-events-none absolute -top-24 -right-24 h-80 w-80 text-line'}
            fill='none'
            stroke='currentColor'
            strokeWidth='1'
          >
            <circle cx='100' cy='100' r='60' />
            <circle cx='100' cy='100' r='2' fill='currentColor' />
            <line x1='0' y1='100' x2='200' y2='100' />
          </svg>
          <div className={'relative flex max-w-xl flex-col gap-4'}>
            <h2 className={'text-2xl font-bold tracking-tight'}>
              {isSignedIn ? 'Today’s fixtures are ready' : 'Start with today’s fixtures'}
            </h2>
            <p className={'text-base text-ink-muted'}>
              {isSignedIn
                ? 'Pick up where the model is: the day’s forecasts, StatPitch’s own picks, and how the record stands.'
                : 'A free account gets three predictions a day across five competitions. Pro opens the market breakdown, the edge on every outcome and the settled ledger.'}
            </p>
            <div className={'mt-2 flex flex-wrap gap-3'}>
              {isSignedIn ? (
                <>
                  <Link to={'/predictions'} className={primaryButton}>
                    Open predictions
                  </Link>
                  <Link to={'/track-record'} className={secondaryButton}>
                    View the track record
                  </Link>
                </>
              ) : (
                <>
                  <Link to={'/login?new=1'} className={primaryButton}>
                    Create a free account
                  </Link>
                  <Link to={'/pricing'} className={secondaryButton}>
                    Compare plans
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default HomePage
