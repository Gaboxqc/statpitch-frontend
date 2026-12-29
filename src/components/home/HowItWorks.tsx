import { useId, useState } from 'react'
import Screenshot from './Screenshot'
import { SCREENS } from './screens'

/**
 * The four stages a fixture goes through, in the order it goes through them —
 * which is why, unlike anything else on the page, these are numbered.
 *
 * Desktop shows one stage at a time beside its screenshot, as tabs; the image
 * crossfades so it is clear what changed. Narrow screens stack every stage with
 * its own image, because a tab strip that hides three quarters of the content
 * is worse than a longer scroll.
 */
const STEPS = [
  {
    title: 'Rate the clubs',
    body: 'Every club carries an Elo rating built from its results. Rest days, venue form and head-to-head history adjust it for the match in front of it, and each prediction lists what moved it most.',
    screen: SCREENS.explain,
  },
  {
    title: 'Forecast the match',
    body: 'A goal model turns those ratings into expected goals, then into probabilities: home, draw and away, goals lines, both teams to score, and the most likely scorelines.',
    screen: SCREENS.forecast,
  },
  {
    title: 'Check the price',
    body: 'Each outcome is compared with a panel of bookmakers. Only when the best available price beats the benchmark by enough does the rule stake a small, fixed slice, and on most days it stakes nothing.',
    screen: SCREENS.market,
  },
  {
    title: 'Keep the record',
    body: 'Every pick is logged before kick-off and settled at the price that was on offer. Each fixture shows its final score against the forecast, and the track record is open to everyone: how every scored prediction compares with the closing odds, good or bad. Settled bets and returns are part of Pro.',
    screen: SCREENS.record,
  },
]

function HowItWorks() {
  const [active, setActive] = useState(0)
  const baseId = useId()

  const onKeyDown = (event: React.KeyboardEvent) => {
    const delta =
      event.key === 'ArrowDown' || event.key === 'ArrowRight'
        ? 1
        : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
          ? -1
          : 0
    if (delta === 0) return
    event.preventDefault()
    const next = (active + delta + STEPS.length) % STEPS.length
    setActive(next)
    document.getElementById(`${baseId}-tab-${next}`)?.focus()
  }

  return (
    <>
      {/* Wide: tabs beside a crossfading screenshot. */}
      <div className={'hidden gap-12 lg:grid lg:grid-cols-[22rem_1fr]'}>
        <div
          role='tablist'
          aria-orientation='vertical'
          aria-label={'How it works'}
          className={'flex flex-col gap-1'}
          onKeyDown={onKeyDown}
        >
          {STEPS.map((step, i) => {
            const selected = i === active
            return (
              <button
                key={step.title}
                id={`${baseId}-tab-${i}`}
                role='tab'
                type='button'
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(i)}
                className={`group relative cursor-pointer rounded-xl px-5 py-4 text-left transition-colors duration-300 ${
                  selected ? 'bg-card' : 'hover:bg-card/60'
                }`}
              >
                {/* The rail fills on the active stage: progress you can see. */}
                <span
                  aria-hidden
                  className={`absolute top-4 bottom-4 left-0 w-0.5 rounded-full transition-colors duration-300 ${
                    selected ? 'bg-primary' : 'bg-line'
                  }`}
                />
                <span className={'flex items-baseline gap-3'}>
                  <span
                    className={`numeric text-sm transition-colors ${selected ? 'text-primary' : 'text-ink-subtle'}`}
                  >
                    {i + 1}
                  </span>
                  <span
                    className={`text-base font-semibold transition-colors ${selected ? 'text-ink' : 'text-ink-muted group-hover:text-ink'}`}
                  >
                    {step.title}
                  </span>
                </span>
                <span
                  className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${
                    selected ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <span className={'overflow-hidden'}>
                    <span className={'block pt-2 pl-6 text-sm text-ink-muted'}>{step.body}</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <div
          id={`${baseId}-panel`}
          role='tabpanel'
          aria-labelledby={`${baseId}-tab-${active}`}
          className={'relative'}
        >
          {/* All four stay mounted and stacked so the swap is a crossfade, not a
              reload; only the active one is visible or announced. */}
          <div className={'grid'}>
            {STEPS.map((step, i) => (
              <div
                key={step.title}
                aria-hidden={i !== active}
                className={`col-start-1 row-start-1 transition-[opacity,translate] duration-500 ease-out ${
                  i === active
                    ? 'translate-y-0 opacity-100'
                    : 'pointer-events-none translate-y-2 opacity-0'
                }`}
              >
                <Screenshot {...step.screen} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Narrow: every stage in sequence. */}
      <ol className={'flex flex-col gap-14 lg:hidden'}>
        {STEPS.map((step, i) => (
          <li key={step.title} className={'flex flex-col gap-4'}>
            <div className={'flex items-baseline gap-3'}>
              <span className={'numeric text-sm text-primary'}>{i + 1}</span>
              <h3 className={'text-lg font-semibold'}>{step.title}</h3>
            </div>
            <p className={'text-sm text-ink-muted'}>{step.body}</p>
            <Screenshot {...step.screen} />
          </li>
        ))}
      </ol>
    </>
  )
}

export default HowItWorks
