import { signalLabel } from '../../utils/humanise'
import { formatDecimal } from '../../utils/format'
import { displayName } from '../../utils/teamName'
import type { Explanation, PredictionReason } from '../../types/api'

/** Bars grow from a centre line, so each half can use at most half the width. */
const HALF_WIDTH = 50

/** A bar of zero width reads as a missing row rather than a small one. */
const MIN_WIDTH = 0.6

function ReasonRow({
  reason,
  club,
  scale,
}: {
  reason: PredictionReason
  club: string
  scale: number
}) {
  const home = reason.favours === 'home'
  const width = Math.max((Math.log(reason.multiplier) / scale) * HALF_WIDTH, MIN_WIDTH)

  return (
    /* Below `sm` the label takes its own line, so it never has to be cut. */
    <li className={'flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:gap-2'}>
      <span className={'text-ink-muted sm:w-52 sm:shrink-0'}>{signalLabel(reason.signal)}</span>

      <span className={'flex items-center gap-2 sm:contents'}>
        <span className={'relative h-3 min-w-16 flex-1'}>
          {/* Only the outer end is rounded: the flat end sits on the line it is
              measured from. */}
          <span
            className={`absolute inset-y-0.5 ${home ? 'rounded-l-full bg-primary/60' : 'rounded-r-full bg-chart-2/60'}`}
            style={
              home ? { right: '50%', width: `${width}%` } : { left: '50%', width: `${width}%` }
            }
          />
          <span className={'absolute inset-y-0 left-1/2 w-px bg-line-strong'} />
        </span>

        <span
          className={`numeric w-14 shrink-0 text-right ${home ? 'text-primary' : 'text-chart-2'}`}
        >
          <span className={'sr-only'}>helps {club} </span>
          &times;{formatDecimal(reason.multiplier)}
        </span>
      </span>
    </li>
  )
}

interface ExplanationBreakdownProps {
  explanation: Explanation | null
  homeTeam: string
  awayTeam: string
}

/**
 * Why the model rates one club above the other: one bar per reason, pointing at
 * the club it helps.
 *
 * The payload also has a list per club, `home` and `away`. Those are measured
 * from zero and not from an average club, so they open with "the goals rating
 * raises the goals" for weak clubs too. They are not drawn, and a match without
 * `reasons` shows nothing rather than those.
 */
function ExplanationBreakdown({ explanation, homeTeam, awayTeam }: ExplanationBreakdownProps) {
  const reasons = explanation?.reasons ?? []
  if (reasons.length === 0) return null

  const clubs = { home: displayName(homeTeam), away: displayName(awayTeam) }
  const scale = Math.max(...reasons.map((r) => Math.log(r.multiplier)), Number.EPSILON)

  return (
    <section className={'flex w-full flex-col gap-3'}>
      <h3 className={'eyebrow text-ink-subtle'}>What drove this prediction</h3>

      {/* Lines up with the bars below: the same label column, gap and figure column. */}
      <div aria-hidden={true} className={'flex items-center gap-2 text-xs font-medium'}>
        <span className={'hidden sm:block sm:w-52 sm:shrink-0'} />
        <span className={'flex min-w-0 flex-1 justify-between gap-4'}>
          <span className={'min-w-0 truncate text-primary'}>&larr; helps {clubs.home}</span>
          <span className={'min-w-0 truncate text-right text-chart-2'}>
            helps {clubs.away} &rarr;
          </span>
        </span>
        <span className={'w-14 shrink-0'} />
      </div>

      <ul className={'flex flex-col gap-2 sm:gap-1'}>
        {reasons.map((reason) => (
          <ReasonRow
            key={reason.signal}
            reason={reason}
            club={clubs[reason.favours]}
            scale={scale}
          />
        ))}
      </ul>

      <p className={'text-xs text-ink-subtle'}>
        &times;1.20 means the reason makes that club&rsquo;s expected goals 20% higher compared with
        the other club&rsquo;s.
      </p>
    </section>
  )
}

export default ExplanationBreakdown
