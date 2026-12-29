import QueryError from '../ui/QueryError'
import { competitionName } from '../../constants/competitions'
import { usePerformance } from '../../hooks/queries'
import { useElapsed } from '../../hooks/useElapsed'
import { COLD_START_HINT_MS } from '../../services/api'
import { formatRelativeTime, toISOString } from '../../utils/datetime'
import { formatCount, formatDecimal, formatSignedDecimal } from '../../utils/format'
import { comparableLogLoss, performanceVerdict } from '../../utils/performanceVerdict'
import type { CompetitionPerformance, PerformanceTotals } from '../../types/api'

const TH = 'py-2 pr-4 text-left font-medium text-ink-subtle whitespace-nowrap'
const TD = 'py-2 pr-4 align-top'
/** The gap to the market is about 0.01, so two decimals would round it away. */
const DECIMALS = 4

function difference({ gap, gap_margin }: PerformanceTotals): string {
  const signed = formatSignedDecimal(gap, DECIMALS)
  return gap_margin === null ? signed : `${signed} ± ${formatDecimal(gap_margin, DECIMALS)}`
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className={'flex flex-col gap-1 rounded-lg border border-line bg-card p-4'}>
      <dt className={'text-xs text-ink-subtle'}>{label}</dt>
      <dd className={'numeric text-lg font-semibold text-ink'}>{value}</dd>
    </div>
  )
}

function CompetitionTable({ rows }: { rows: CompetitionPerformance[] }) {
  return (
    <div className={'overflow-x-auto'}>
      <table className={'w-full border-collapse text-xs'}>
        <caption className={'sr-only'}>Prediction accuracy by competition</caption>
        <thead>
          <tr className={'border-b border-line'}>
            <th scope={'col'} className={TH}>
              Competition
            </th>
            <th scope={'col'} className={`${TH} text-right`}>
              Matches
            </th>
            <th scope={'col'} className={`${TH} text-right`}>
              Our model
            </th>
            <th scope={'col'} className={`${TH} text-right`}>
              Closing odds
            </th>
            <th scope={'col'} className={`${TH} text-right`}>
              Difference
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.competition_id} className={'border-b border-line'}>
              <th scope={'row'} className={`${TD} text-left font-medium text-ink`}>
                {competitionName(row.competition_id)}
                {!row.minimum_reached && (
                  <span className={'block font-normal text-ink-subtle'}>Too few matches</span>
                )}
              </th>
              <td className={`${TD} numeric text-right`}>{formatCount(row.matches)}</td>
              <td className={`${TD} numeric text-right`}>
                {formatDecimal(comparableLogLoss(row), DECIMALS)}
              </td>
              <td className={`${TD} numeric text-right`}>
                {formatDecimal(row.market_log_loss, DECIMALS)}
              </td>
              <td className={`${TD} numeric text-right whitespace-nowrap`}>{difference(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * How the predictions did against the closing odds, for anybody. No figure is
 * ever coloured: green or red would read as a result long before there is one,
 * and the sentence on top already says what the numbers allow.
 */
function PublicRecord() {
  const { performance, loading, error } = usePerformance()
  const slow = useElapsed(COLD_START_HINT_MS)

  if (loading)
    return (
      <div className={'flex flex-col gap-3'}>
        <div className={'h-40 bg-secondary animate-pulse rounded-lg'} />
        <p className={'text-xs text-ink-subtle'} role={'status'}>
          {slow ? 'Still loading the track record.' : ''}
          <span className={'sr-only'}>{slow ? '' : 'Loading the track record'}</span>
        </p>
      </div>
    )
  if (error) return <QueryError error={error} />
  if (!performance) return null

  const { total, by_competition, updated_at } = performance

  return (
    <div className={'flex flex-col gap-6'}>
      <p className={'max-w-2xl text-lg font-semibold text-ink'}>
        {performanceVerdict(performance)}
      </p>

      {total !== null && total.matches > 0 && (
        <>
          <dl className={'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'}>
            <Figure label={'Matches scored'} value={formatCount(total.matches)} />
            <Figure
              label={'Our model’s average error'}
              value={formatDecimal(comparableLogLoss(total), DECIMALS)}
            />
            <Figure
              label={'Closing odds’ average error'}
              value={formatDecimal(total.market_log_loss, DECIMALS)}
            />
            <Figure label={'Difference ± margin of error'} value={difference(total)} />
          </dl>
          <p className={'max-w-2xl text-xs text-ink-subtle'}>
            The error is log loss: lower is better, and a confident wrong prediction costs the most.
            A difference above 0 means our model was less accurate. The comparison uses the{' '}
            {total.matches_with_odds} scored matches that have closing odds.
          </p>
          {by_competition.length > 0 && <CompetitionTable rows={by_competition} />}
        </>
      )}

      {updated_at !== null && (
        <p className={'text-xs text-ink-subtle'}>
          Updated <time dateTime={toISOString(updated_at)}>{formatRelativeTime(updated_at)}</time>
        </p>
      )}
    </div>
  )
}

export default PublicRecord
