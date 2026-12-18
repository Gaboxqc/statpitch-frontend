import { LogoIcon, MenuIcon, CloseIcon } from '../../assets/icons/index'
import { useId, useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useAccount, useLogout } from '../../hooks/useAccount'
import { useAdminSession } from '../../hooks/useAdminSession'
import { TIER_LABELS } from '../../constants/tiers'

/** The four places a reader goes, in the order they are likely to go there. */
const PRIMARY = [
  { to: '/', label: 'Home', end: true },
  { to: '/predictions', label: 'Predictions', end: false },
  { to: '/bets', label: 'Today\u2019s picks', end: false },
  { to: '/track-record', label: 'Track record', end: false },
]

const pill = 'rounded-full px-3 py-1.5 text-sm transition-colors duration-200'
const pillOn = 'bg-secondary text-ink'
const pillOff = 'text-ink-muted hover:text-ink'

function Navbar() {
  const [isOpened, setIsOpened] = useState(false)
  const menuId = useId()
  const { account, tier, isSignedIn, loading } = useAccount()
  /**
   * One `/auth/me` per session decides whether the administration entry exists
   * at all. It is asked unconditionally because the alternative is an admin who
   * cannot reach `/admin` without typing it — and the answer for everybody else
   * is a single fast 401 that reads as "no", not as a failure.
   */
  const { isAdmin } = useAdminSession()
  const signOut = useLogout()
  const close = () => setIsOpened(false)

  return (
    <header
      className={
        'fixed top-0 right-0 left-0 z-50 border-b border-line bg-background/80 backdrop-blur-xl backdrop-saturate-150'
      }
    >
      <nav className={'measure flex flex-col'}>
        <div className={'flex h-14 items-center justify-between gap-4 text-ink'}>
          <Link
            to={'/'}
            className={'flex items-center gap-2 text-lg font-bold tracking-tight'}
            onClick={close}
          >
            <LogoIcon className={'h-5 w-5 text-primary'} />
            <span>
              Stat<span className={'text-primary'}>Pitch</span>
            </span>
          </Link>

          <div className={'hidden items-center gap-1 md:flex'}>
            {PRIMARY.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `${pill} ${isActive ? pillOn : pillOff}`}
              >
                {item.label}
              </NavLink>
            ))}
            {/* Anonymous readers are choosing whether to buy; signed-in ones
                are choosing whether to move up, and Elite has nowhere to move
                up to — so it gets no entry rather than an invitation that
                cannot be accepted. */}
            {!isSignedIn && (
              <NavLink
                to={'/pricing'}
                className={({ isActive }) => `${pill} ${isActive ? pillOn : pillOff}`}
              >
                Pricing
              </NavLink>
            )}
            {isSignedIn && tier !== 'elite' && (
              <NavLink
                to={'/pricing'}
                className={({ isActive }) =>
                  `${pill} ${isActive ? pillOn : 'text-primary hover:text-ink'}`
                }
              >
                Upgrade
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to={'/admin'}
                className={({ isActive }) =>
                  `${pill} ${isActive ? 'bg-secondary text-chart-3' : 'text-chart-3 hover:text-ink'}`
                }
              >
                Admin
              </NavLink>
            )}
          </div>

          <div className={'flex items-center gap-3'}>
            {/* Nothing until the first /me settles: guessing wrong here flashes
                the wrong identity at somebody who is already signed in. */}
            {!loading && !isSignedIn && (
              <Link
                to={'/login'}
                className={'text-sm text-ink-muted transition-colors hover:text-ink'}
              >
                Sign in
              </Link>
            )}
            {isSignedIn && (
              <NavLink
                to={'/account'}
                title={account?.email}
                className={({ isActive }) =>
                  `hidden items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors md:inline-flex ${
                    isActive
                      ? 'border-line-strong text-ink'
                      : 'border-line text-ink-muted hover:border-line-strong hover:text-ink'
                  }`
                }
              >
                <span aria-hidden className={'h-1.5 w-1.5 rounded-full bg-primary'} />
                {TIER_LABELS[tier]}
              </NavLink>
            )}
            {!loading &&
              (isSignedIn ? (
                <button
                  type='button'
                  onClick={() => signOut.mutate()}
                  disabled={signOut.isPending}
                  className={
                    'hidden cursor-pointer text-sm text-ink-muted transition-colors hover:text-ink disabled:cursor-progress md:block'
                  }
                >
                  Sign out
                </button>
              ) : (
                <Link
                  to={'/login?new=1'}
                  className={
                    'hidden rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground transition-[filter] hover:brightness-110 md:block'
                  }
                >
                  Get started
                </Link>
              ))}
            <button
              className={
                'cursor-pointer rounded-full border border-line-strong p-1.5 text-ink-muted md:hidden'
              }
              onClick={() => setIsOpened((prev) => !prev)}
              aria-label={isOpened ? 'Close menu' : 'Open menu'}
              aria-expanded={isOpened}
              aria-controls={menuId}
              type='button'
            >
              {isOpened ? <CloseIcon className={'h-5 w-5'} /> : <MenuIcon className={'h-5 w-5'} />}
            </button>
          </div>
        </div>

        <div
          id={menuId}
          className={`animate-fade flex-col gap-1 pb-4 text-sm md:hidden ${isOpened ? 'flex' : 'hidden'}`}
        >
          {PRIMARY.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `w-full rounded-md px-3 py-2 ${isActive ? 'bg-secondary text-ink' : 'text-ink-muted'}`
              }
              onClick={close}
            >
              {item.label}
            </NavLink>
          ))}
          {(!isSignedIn || tier !== 'elite') && (
            <NavLink
              to={'/pricing'}
              className={({ isActive }) =>
                `w-full rounded-md px-3 py-2 ${isActive ? 'bg-secondary text-ink' : isSignedIn ? 'text-primary' : 'text-ink-muted'}`
              }
              onClick={close}
            >
              {isSignedIn ? 'Upgrade' : 'Pricing'}
            </NavLink>
          )}
          {isSignedIn && (
            <NavLink
              to={'/account'}
              className={({ isActive }) =>
                `w-full rounded-md px-3 py-2 ${isActive ? 'bg-secondary text-ink' : 'text-ink-muted'}`
              }
              onClick={close}
            >
              Account
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to={'/admin'}
              className={({ isActive }) =>
                `w-full rounded-md px-3 py-2 ${isActive ? 'bg-secondary text-ink' : 'text-chart-3'}`
              }
              onClick={close}
            >
              Admin
            </NavLink>
          )}
          {!loading &&
            (isSignedIn ? (
              <button
                type='button'
                onClick={() => {
                  close()
                  signOut.mutate()
                }}
                disabled={signOut.isPending}
                className={
                  'mt-2 w-full cursor-pointer rounded-full border border-line-strong p-2 text-center text-sm text-ink-muted disabled:cursor-progress'
                }
              >
                Sign out
              </button>
            ) : (
              <Link
                to={'/login?new=1'}
                className={
                  'mt-2 w-full rounded-full bg-primary p-2 text-center text-sm font-semibold text-primary-foreground'
                }
                onClick={close}
              >
                Get started free
              </Link>
            ))}
        </div>
      </nav>
    </header>
  )
}

export { Navbar }
