import { useSearchParams } from 'react-router'
import EquityCurve from '../components/track-record/EquityCurve'
import CalibrationChart from '../components/track-record/CalibrationChart'
import RoiSummary from '../components/track-record/RoiSummary'
import LedgerTable from '../components/track-record/LedgerTable'
import PickRecords from '../components/track-record/PickRecords'
import PublicRecord from '../components/track-record/PublicRecord'
import QueryError from '../components/ui/QueryError'
import Upsell from '../components/ui/Upsell'
import { isPaymentRequired } from '../services/api'
import { useSession } from '../hooks/useSession'
import { useCompetitionScope, useLedger, useStats } from '../hooks/queries'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { DISCLAIMER } from '../constants/content'
import { BASES } from '../constants/bases'
import type { Basis } from '../types/api'

const PAGE_SIZE = 10
/** The API caps a page at 100, which is also as much curve as is worth drawing. */
const CURVE_SIZE = 100

const isBasis = (value: string | null): value is Basis =>
  value !== null && (BASES as string[]).includes(value)

function SettledUpsell() {
  return (
    <Upsell
      title={'The settled record is part of Pro.'}
      detail={
        'Every published selection, the price it was taken at, whether it landed, and the rolling ROI each strategy actually returned.'
      }
    />
  )
}

/**
 * The bets themselves. Mounted only for somebody signed in: every route in here
 * is Pro, and asking them on behalf of a visitor is three refusals known ahead.
 */
function SettledRecord() {
  const [searchParams, setSearchParams] = useSearchParams()
  const basis = isBasis(searchParams.get('basis'))
    ? (searchParams.get('basis') as Basis)
    : undefined
  const competitionId = searchParams.get('competition') ?? undefined
  const offset = Math.max(0, Number(searchParams.get('offset') ?? 0) || 0)

  const update = (next: Record<string, string | null>) => {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        for (const [key, value] of Object.entries(next)) {
          if (value) params.set(key, value)
          else params.delete(key)
        }
        return params
      },
      { replace: true },
    )
  }

  const { stats, loading: statsLoading, error: statsError } = useStats()
  const settleable = useCompetitionScope().list.filter((entry) => entry.priced)
  // Unfiltered and unpaginated, so the curve shows the whole record rather than
  // whichever slice the table happens to be showing.
  const { bets: curveBets, error: curveError } = useLedger({ limit: CURVE_SIZE })
  // Asked of the API rather than assumed: before it knows the series, filtering
  // by it is an error.
  const hasExperimental = stats?.roi.some((entry) => entry.basis === 'experimental') ?? false
  const {
    bets,
    total,
    loading: ledgerLoading,
    error: ledgerError,
  } = useLedger({ basis, competition_id: competitionId, offset, limit: PAGE_SIZE })

  /**
   * Every figure on this page comes from a Pro route, so below Pro all three
   * queries 402 together. That is one fact about the reader's plan, not three
   * failures, and it is answered once — four upsells stacked down a page would
   * be shouting the same sentence at somebody who already heard it.
   */
  const paywalled =
    isPaymentRequired(statsError) || isPaymentRequired(curveError) || isPaymentRequired(ledgerError)

  if (paywalled) return <SettledUpsell />

  return (
    <>
      <p className={'text-sm text-ink-muted max-w-2xl'}>
        Every selection we publish is recorded before kick-off and settled against a real bookmaker
        price at one unit a bet.
      </p>

      <section className={'flex flex-col gap-4'}>
        <h2 className={'text-sm font-medium text-ink-muted'}>Return on investment</h2>
        {statsError ? (
          <QueryError error={statsError} />
        ) : statsLoading ? (
          <div className={'h-40 bg-secondary animate-pulse rounded-lg'} />
        ) : (
          stats && <RoiSummary roi={stats.roi} />
        )}
      </section>

      {/* Above the curve on purpose: whether the probabilities hold up is a
          stronger claim than what they returned, and it is the one nobody in
          this space publishes. */}
      <section className={'flex flex-col gap-4'}>
        <h2 className={'text-sm font-medium text-ink-muted'}>Are the probabilities honest?</h2>
        {curveError ? (
          <QueryError error={curveError} />
        ) : (
          // Without the Experimental ones: the chart pools every bet it is given, and
          // the two labels are never added together.
          <CalibrationChart bets={curveBets.filter((bet) => bet.basis !== 'experimental')} />
        )}
      </section>

      <section className={'flex flex-col gap-4'}>
        <h2 className={'text-sm font-medium text-ink-muted'}>Cumulative profit and loss</h2>
        {curveError ? <QueryError error={curveError} /> : <EquityCurve bets={curveBets} />}
      </section>

      <section className={'flex flex-col gap-4'}>
        <div className={'flex flex-wrap items-center justify-between gap-4'}>
          <h2 className={'text-sm font-medium text-ink-muted'}>Settled bets</h2>

          <div className={'flex items-center gap-2 text-xs'}>
            <label className={'flex items-center gap-2'}>
              <span className={'sr-only'}>Strategy</span>
              <select
                value={basis ?? ''}
                onChange={(event) => update({ basis: event.target.value || null, offset: null })}
                className={
                  'text-xs bg-secondary border border-line-strong text-ink rounded-md py-1 px-2 cursor-pointer'
                }
              >
                <option value={''}>Every strategy</option>
                <option value={'1x2'}>1X2 only</option>
                <option value={'overall'}>All markets</option>
                <option value={'rule'}>StatPitch rule</option>
                {hasExperimental && <option value={'experimental'}>Experimental</option>}
              </select>
            </label>

            <label className={'flex items-center gap-2'}>
              <span className={'sr-only'}>Competition</span>
              <select
                value={competitionId ?? ''}
                onChange={(event) =>
                  update({ competition: event.target.value || null, offset: null })
                }
                className={
                  'text-xs bg-secondary border border-line-strong text-ink rounded-md py-1 px-2 cursor-pointer'
                }
              >
                <option value={''}>All competitions</option>
                {/* Only what has a market. The ledger holds settled bets, and a
                      cup without prices cannot put one there — offering it is a
                      filter guaranteed to return nothing, which reads as a gap
                      in the record. */}
                {settleable.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.short}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {ledgerError ? (
          <QueryError error={ledgerError} />
        ) : ledgerLoading ? (
          <div className={'h-64 bg-secondary animate-pulse rounded-lg'} />
        ) : (
          <LedgerTable
            bets={bets}
            total={total}
            offset={offset}
            limit={PAGE_SIZE}
            onOffsetChange={(next) => update({ offset: next === 0 ? null : String(next) })}
          />
        )}
      </section>
    </>
  )
}

function TrackRecordPage() {
  useDocumentTitle('Track record')
  const { isSignedIn, loading: sessionLoading } = useSession()

  return (
    <div className={'measure pt-10 pb-24 flex flex-col gap-12'}>
      <header className={'flex flex-col gap-2'}>
        <h1 className={'text-xl font-semibold text-ink'}>Track record</h1>
        <p className={'text-sm text-ink-muted max-w-2xl'}>
          Every prediction is saved before kick-off and scored after the match, good or bad. The
          yardstick is the bookmakers’ closing odds, a hard forecast to beat.
        </p>
      </header>

      <section className={'flex flex-col gap-4'}>
        <h2 className={'text-sm font-medium text-ink-muted'}>
          Predictions against the closing odds
        </h2>
        <PublicRecord />
      </section>

      <PickRecords />

      {sessionLoading ? (
        <div className={'h-24 bg-secondary animate-pulse rounded-lg'} />
      ) : isSignedIn ? (
        <SettledRecord />
      ) : (
        <SettledUpsell />
      )}

      <p className={'text-xs text-ink-subtle border-t border-line pt-4'}>
        {DISCLAIMER.short} {DISCLAIMER.body}
      </p>
    </div>
  )
}

export default TrackRecordPage
