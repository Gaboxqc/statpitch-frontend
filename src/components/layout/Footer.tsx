import { useId, useState } from 'react'
import { Link } from 'react-router'
import { LogoIcon } from '../../assets/icons/index'
import { BRAND, DISCLAIMER } from '../../constants/content'
import { useCompetitionScope } from '../../hooks/queries'
import { useAccount } from '../../hooks/useAccount'
import { useSession } from '../../hooks/useSession'

/** The same split as the navbar: the app for somebody signed in, the pitch for a visitor. */
const SIGNED_IN = [
  { to: '/predictions', label: 'Predictions' },
  { to: '/bets', label: 'Today\u2019s picks' },
  { to: '/track-record', label: 'Track record' },
]
const SIGNED_OUT = [
  { to: '/', label: 'How it works' },
  { to: '/track-record', label: 'Track record' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/login', label: 'Sign in' },
]

/**
 * The thinnest surface in the app carried a disclaimer and a copyright line.
 * What belongs here is what is true of the whole product rather than of one
 * fixture — what is covered, and how much of it can produce a bet at all, which
 * was previously stated once, halfway down the pricing page.
 */
function Footer() {
  const [isOpened, setIsOpened] = useState(false)
  const detailId = useId()
  const { counts } = useCompetitionScope()
  const { isSignedIn, isCustomer, loading } = useSession()
  const { tier } = useAccount()
  const links = loading
    ? []
    : isSignedIn
      ? // Elite has nothing above it, so no price list to send them to.
        isCustomer && tier !== 'elite'
        ? [...SIGNED_IN, { to: '/pricing', label: 'Upgrade' }]
        : SIGNED_IN
      : SIGNED_OUT

  return (
    <footer className={'bg-card text-ink mt-24 border-t border-line'}>
      <div className={'measure flex flex-col gap-10 py-14'}>
        <div className={'grid gap-8 sm:grid-cols-2 lg:grid-cols-3'}>
          <div className={'flex flex-col gap-3'}>
            <Link
              to={isSignedIn ? '/predictions' : '/'}
              className={'flex w-fit items-center gap-2 font-semibold tracking-tight'}
            >
              <LogoIcon className={'h-5 w-5 text-primary'} />
              <span>
                Stat<span className={'text-primary'}>Pitch</span>
              </span>
            </Link>
            <p className={'max-w-xs text-sm text-ink-subtle'}>
              Calibrated probabilities for every fixture, priced against the market.
            </p>
          </div>

          <nav className={'flex flex-col gap-2'} aria-label={'Footer'}>
            <p className={'eyebrow text-ink-subtle'}>Product</p>
            <ul className={'flex flex-col gap-2 text-sm'}>
              {links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={'text-ink-muted transition-colors hover:text-ink'}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={'flex flex-col gap-2'}>
            <p className={'eyebrow text-ink-subtle'}>Coverage</p>
            <p className={'text-sm text-ink-muted'}>
              <span className={'numeric text-ink'}>{counts.total}</span> competitions, of which{' '}
              <span className={'numeric text-ink'}>{counts.priced}</span> are priced against a
              bookmaker market and <span className={'numeric text-ink'}>{counts.stakeable}</span>{' '}
              can produce a bet.
            </p>
            {/* Three numbers rather than two, because the gap between the last
                pair is the one nobody expects: two leagues are served, predicted
                and priced in full, and still sit outside the rule's measured
                scope. Worth saying once somewhere permanent. */}
            <p className={'text-xs text-ink-subtle'}>
              A competition with no odds market can produce a prediction, never a selection — and a
              priced one can still fall outside the scope the selection rule was measured on.
            </p>
          </div>
        </div>

        <div
          className={
            'flex flex-col gap-4 border-t border-line pt-6 text-xs lg:flex-row lg:items-start lg:justify-between'
          }
        >
          <p className={'text-ink-subtle lg:max-w-3xl'}>
            <span className={'text-ink-muted'}>{DISCLAIMER.short}</span> {DISCLAIMER.body}{' '}
            <span id={detailId} hidden={!isOpened}>
              {DISCLAIMER.extended}{' '}
            </span>
            <button
              type='button'
              className={'cursor-pointer text-ink-muted underline'}
              aria-expanded={isOpened}
              aria-controls={detailId}
              onClick={() => setIsOpened((prev) => !prev)}
            >
              {isOpened ? 'Less' : 'Read more'}
            </button>
          </p>
          <p className={'text-ink-subtle lg:shrink-0'}>
            © <span className={'numeric'}>{new Date().getFullYear()}</span> {BRAND}
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
