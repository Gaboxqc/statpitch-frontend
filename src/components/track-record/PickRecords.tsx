import { EVIDENCE } from '../../constants/content'
import { usePerformance } from '../../hooks/queries'
import { formatDecimal, formatSignedDecimal, formatSignedFraction } from '../../utils/format'
import { picksVerdict, thousands } from '../../utils/picksVerdict'
import type { Evidence } from '../../utils/evidence'
import type { PickTotals } from '../../types/api'

const LABELS: Evidence[] = ['proven', 'experimental']

function gain({ average_gain, gain_margin }: PickTotals): string {
  const signed = formatSignedFraction(average_gain)
  return gain_margin === null ? signed : `${signed} ± ${formatDecimal(gain_margin * 100)}%`
}

function profit({ profit_units, average_return }: PickTotals): string {
  if (profit_units === null) return '—'
  return `${formatSignedDecimal(profit_units)} units (${formatSignedFraction(average_return, 1)})`
}

function LabelRecord({
  label,
  totals,
  minimum,
}: {
  label: Evidence
  totals: PickTotals
  minimum: number
}) {
  const figures = [
    { name: 'Picks recorded', value: thousands(totals.picks) },
    { name: 'Picks settled', value: thousands(totals.settled) },
    ...(totals.settled > 0
      ? [
          { name: 'Average gain over the closing price ± margin of error', value: gain(totals) },
          { name: 'Profit with one unit on each', value: profit(totals) },
        ]
      : []),
  ]

  return (
    <section
      aria-label={`${EVIDENCE[label].label} picks`}
      className={'flex flex-col gap-4 rounded-lg border border-line bg-card p-5'}
    >
      <div className={'flex flex-col gap-1'}>
        <h3 className={'text-sm font-semibold text-ink'}>{EVIDENCE[label].label}</h3>
        <p className={'text-xs text-ink-subtle'}>{EVIDENCE[label].detail}</p>
      </div>
      <p className={'text-sm text-ink'}>{picksVerdict(totals, minimum)}</p>
      <dl className={'grid grid-cols-2 gap-4'}>
        {figures.map(({ name, value }) => (
          <div key={name} className={'flex flex-col justify-between gap-1'}>
            <dt className={'text-xs text-ink-subtle'}>{name}</dt>
            <dd className={'numeric text-base font-semibold text-ink'}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * How the betting picks did, for anybody. The labels stand side by side and
 * nothing adds them up. No figure is coloured, for the same reason as in
 * `PublicRecord`, which also speaks for both when the totals are loading or fail.
 */
function PickRecords() {
  const { performance } = usePerformance()
  const picks = performance?.picks
  if (!picks) return null

  return (
    <section className={'flex flex-col gap-4'}>
      <h2 className={'text-sm font-medium text-ink-muted'}>
        Betting picks against the closing price
      </h2>
      <div className={'grid grid-cols-1 gap-4 md:grid-cols-2'}>
        {LABELS.map((label) => (
          <LabelRecord
            key={label}
            label={label}
            totals={picks[label]}
            minimum={picks.minimum_picks}
          />
        ))}
      </div>
      <p className={'max-w-2xl text-xs text-ink-subtle'}>
        Every recorded pick counts, including those the site didn’t show. The gain is how far the
        market moved towards a pick between the time we recorded it and kick-off. It says more than
        the profit, which depends mostly on luck until there are thousands of picks.
      </p>
    </section>
  )
}

export default PickRecords
