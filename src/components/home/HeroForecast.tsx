import { useEffect, useState } from 'react'
import { ThunderIcon } from '../../assets/icons/index'
import TeamCrest from '../ui/TeamCrest'

/**
 * The hero's one orchestrated moment: a forecast assembling itself the way the
 * model builds it — probabilities first, then the scorelines behind them, then
 * the price check that decides whether anything is staked.
 *
 * An illustrative fixture, labelled as one: the figures are written to be
 * plausible and internally consistent, not taken from a live payload. The
 * crests are the real ones the API serves.
 */
const ASSETS = 'https://assets.gabrielmayorga.dev/statpitch'

const HOME = {
  name: 'FC Barcelona',
  // Not in any payload this page can read today; the crest falls back to the
  // club's initials until the asset's address is filled in here.
  crest: null as string | null,
}
const AWAY = {
  name: 'Internazionale',
  crest: `${ASSETS}/crests/inter-milan/4d01b36b72abfe2f-512.webp`,
}

const SPLIT = [
  { label: 'Home', value: 48.6, bar: 'bg-primary', ink: 'text-primary' },
  { label: 'Draw', value: 24.9, bar: 'bg-line-strong', ink: 'text-ink' },
  { label: 'Away', value: 26.5, bar: 'bg-chart-2', ink: 'text-chart-2' },
]

const SCORES = [
  { score: '1–1', p: 11.6 },
  { score: '2–1', p: 10.2 },
  { score: '1–0', p: 8.7 },
  { score: '2–0', p: 7.4 },
]

const COUNT_MS = 1100

/** Counts 0 → target once, eased; jumps straight there for reduced motion. */
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)

function useCountUp(target: number, delay: number) {
  // Readers who ask for less motion start at the answer and never animate.
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0))

  useEffect(() => {
    if (prefersReducedMotion()) return
    let frame = 0
    const start = performance.now() + delay
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / COUNT_MS))
      setValue(target * (1 - Math.pow(1 - t, 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, delay])

  return value
}

function Figure({ value, delay, className }: { value: number; delay: number; className: string }) {
  const shown = useCountUp(value, delay)
  return <span className={`numeric ${className}`}>{shown.toFixed(1)}%</span>
}

function HeroForecast() {
  return (
    <figure className={'relative isolate'}>
      {/* Halfway line and centre circle, drawn behind the slip. The pitch is
          the one piece of decoration the subject earns. */}
      <svg
        aria-hidden='true'
        viewBox='0 0 400 400'
        className={
          'pointer-events-none absolute -inset-10 -z-10 h-[calc(100%+5rem)] w-[calc(100%+5rem)] text-line'
        }
        fill='none'
        stroke='currentColor'
        strokeWidth='1.5'
      >
        <line
          x1='200'
          y1='0'
          x2='200'
          y2='400'
          pathLength={1}
          className={'animate-draw'}
          strokeDasharray='1'
        />
        <circle
          cx='200'
          cy='200'
          r='185'
          pathLength={1}
          className={'animate-draw'}
          strokeDasharray='1'
        />
        <circle cx='200' cy='200' r='3' fill='currentColor' />
      </svg>

      <div
        className={
          'animate-rise relative rounded-2xl border border-line bg-card p-5 shadow-[0_24px_80px_-32px_rgba(16,185,129,0.35)] sm:p-6'
        }
      >
        <div className={'flex items-center justify-between gap-4 text-xs text-ink-subtle'}>
          <span className={'flex items-center gap-2'}>
            <span className={'relative flex h-2 w-2'}>
              <span
                className={
                  'absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden'
                }
              />
              <span className={'relative inline-flex h-2 w-2 rounded-full bg-primary'} />
            </span>
            Example forecast
          </span>
          <span>
            Champions League · <span className={'numeric'}>21:00</span>
          </span>
        </div>

        <ul className={'mt-5 flex flex-col gap-3'}>
          {[
            { team: HOME, part: SPLIT[0], ink: 'text-ink' },
            { team: AWAY, part: SPLIT[2], ink: 'text-ink-muted' },
          ].map(({ team, part, ink }) => (
            <li key={team.name} className={'flex items-center gap-3'}>
              <TeamCrest name={team.name} url={team.crest} className={'h-9 w-9'} />
              <p className={`flex-1 text-lg font-semibold tracking-tight ${ink}`}>{team.name}</p>
              <Figure
                value={part.value}
                delay={300}
                className={`text-lg font-semibold ${part.ink}`}
              />
            </li>
          ))}
        </ul>

        <div className={'mt-5 flex h-2 w-full gap-0.5 overflow-hidden rounded-full'} aria-hidden>
          {SPLIT.map((part, i) => (
            <div
              key={part.label}
              className={`${part.bar} animate-grow origin-start delay-var h-full`}
              style={
                { width: `${part.value}%`, '--delay': `${300 + i * 160}ms` } as React.CSSProperties
              }
            />
          ))}
        </div>
        <dl className={'mt-3 grid grid-cols-3 text-xs'}>
          {SPLIT.map((part, i) => (
            <div key={part.label} className={i === 1 ? 'text-center' : i === 2 ? 'text-right' : ''}>
              <dt className={'text-ink-subtle'}>{part.label}</dt>
              <dd>
                <Figure value={part.value} delay={300} className={`font-medium ${part.ink}`} />
              </dd>
            </div>
          ))}
        </dl>

        <div className={'mt-6 border-t border-line pt-4'}>
          <p className={'text-xs text-ink-subtle'}>Most likely scorelines</p>
          <ul className={'mt-2 grid grid-cols-4 gap-2'}>
            {SCORES.map((row, i) => (
              <li
                key={row.score}
                className={'animate-rise delay-var rounded-md bg-secondary px-2 py-2 text-center'}
                style={{ '--delay': `${900 + i * 90}ms` } as React.CSSProperties}
              >
                <p className={'numeric text-sm font-semibold'}>{row.score}</p>
                <p className={'numeric text-2xs text-ink-subtle'}>{row.p.toFixed(1)}%</p>
              </li>
            ))}
          </ul>
        </div>

        <div
          className={
            'animate-rise delay-var mt-4 flex items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3'
          }
          style={{ '--delay': '1500ms' } as React.CSSProperties}
        >
          <div className={'flex items-center gap-2'}>
            <ThunderIcon className={'h-4 w-4 text-primary'} />
            <div>
              <p className={'text-sm font-medium'}>Value pick: home win</p>
              <p className={'text-xs text-ink-subtle'}>
                Best price <span className={'numeric text-ink-muted'}>2.18</span>, benchmark{' '}
                <span className={'numeric text-ink-muted'}>2.12</span>
              </p>
            </div>
          </div>
          <div className={'text-right'}>
            <p className={'numeric text-sm font-semibold text-primary'}>+0.62%</p>
            <p className={'text-2xs text-ink-subtle'}>edge</p>
          </div>
        </div>
      </div>
    </figure>
  )
}

export default HeroForecast
