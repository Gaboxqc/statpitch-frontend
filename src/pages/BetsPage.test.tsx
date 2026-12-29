import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { AxiosError } from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import BetsPage from './BetsPage'
import { renderWithQuery } from '../test/renderWithQuery'
import { selectionsFixture } from '../test/fixtures'
import * as service from '../services/predictions'
import type { BetPick, BetsToday } from '../types/api'

const pick: BetPick = {
  ...selectionsFixture[0],
  fixture_id: 'ENG.PL|2026-2027|Arsenal FC|Chelsea FC',
  competition_id: 'ENG.PL',
  competition_name: 'English Premier League',
  competition_short_name: 'Premier League',
  competition_icon_url: null,
  home_team: 'Arsenal FC',
  away_team: 'Chelsea FC',
  home_crest_url: null,
  away_crest_url: null,
  match_date: '2026-09-01',
  commence_time: '2026-09-01T14:00:00',
}

const experimentalPick: BetPick = {
  ...pick,
  fixture_id: 'NED.EREDIVISIE|2026-2027|AFC Ajax|PSV',
  competition_id: 'NED.EREDIVISIE',
  competition_short_name: 'Eredivisie',
  home_team: 'AFC Ajax',
  away_team: 'PSV',
  evidence: 'experimental',
  shown: true,
  stake_fraction: 0,
}

const day = (over: Partial<BetsToday> = {}): BetsToday => ({
  match_date: '2026-09-01',
  bets: [],
  count: 0,
  caveat: null,
  confidence_caveat: null,
  disclaimer: 'Advisory only. No bookmaker integration, no wagers, no funds held.',
  reason: 'No fixture today carries a published price.',
  empty_because: { cause: 'fixtures_today_carry_no_price' },
  binding_constraint: null,
  assessed: 0,
  prices_checked: 0,
  qualified_by_rule: 0,
  total_exposure: 0,
  selection_rule: null,
  selection_rule_competitions: null,
  selection_rule_status: 'experimental',
  config_status: 'experimental',
  by_basis: null,
  model_version: 'goals-20260813',
  config_version: null,
  generated_at: null,
  synced_at: '2026-09-01T13:00:00',
  ...over,
})

const serve = (bets: BetsToday) => vi.spyOn(service, 'getBetsToday').mockResolvedValue(bets)

const withPicks = () =>
  day({
    bets: [pick],
    count: 1,
    caveat: 'The rule carries five seasons of measured value; this book panel does not.',
    assessed: 118,
    prices_checked: 91,
    qualified_by_rule: 4,
    total_exposure: 0.00125,
  })

afterEach(() => vi.restoreAllMocks())

describe('BetsPage', () => {
  /**
   * The common case by a wide margin, and the one most likely to be read as a
   * failure. An empty day is a 200 with a reason, never a 404.
   */
  it('says "no bet today" instead of reporting an error', async () => {
    serve(day({ prices_checked: 57, assessed: 84 }))
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText('No bet today.')).toBeInTheDocument()
    // The 27 that only our own model priced are not prices anybody checked.
    expect(screen.getByText('57 prices checked, none good enough for a stake.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says when the prices are what is missing', async () => {
    serve(day({ empty_because: { fixtures_today: 4 } }))
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText('No bet today.')).toBeInTheDocument()
    expect(screen.getByText(/no bookmaker prices have arrived/i)).toBeInTheDocument()
  })

  it('says when there is no football', async () => {
    serve(day({ empty_because: { fixtures_today: 0 } }))
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText('There are no matches today.')).toBeInTheDocument()
  })

  /** Every morning until the daily copy runs. The API's own reason is an
   *  instruction for whoever runs the service, and members used to read it. */
  it('does not say "no bet" before today has arrived', async () => {
    serve(
      day({
        synced_at: null,
        reason: 'No daily pick has been synced for this date yet. Run POST /statpitch/sync.',
        empty_because: null,
      }),
    )
    const { container } = renderWithQuery(<BetsPage />)

    expect(await screen.findByText(/aren’t ready yet/i)).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/no bet today|POST|sync/i)
  })

  it('claims nothing it was not told by an older API', async () => {
    serve(day({ prices_checked: undefined, assessed: 27 }))
    const { container } = renderWithQuery(<BetsPage />)

    expect(await screen.findByText('No bet today.')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/prices checked|no bookmaker prices/i)
  })

  it('shows an Experimental pick with its label and no stake', async () => {
    serve(day({ experimental: [experimentalPick], prices_checked: 57 }))
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText('No bet today.')).toBeInTheDocument()
    const item = screen.getByText('Ajax').closest('li')!.parentElement!.closest('li')!
    expect(within(item).getByText('Experimental')).toBeInTheDocument()
    expect(within(item).getByText('No stake')).toBeInTheDocument()
    expect(within(item).queryByText('Value pick')).not.toBeInTheDocument()
    expect(screen.getByText(/no recommended stake/i)).toBeInTheDocument()
  })

  it('keeps the two labels in sections of their own', async () => {
    serve({
      ...withPicks(),
      bets: [{ ...pick, evidence: 'proven', shown: true }],
      experimental: [experimentalPick],
    })
    const { container } = renderWithQuery(<BetsPage />)

    expect(await screen.findByRole('heading', { name: 'Experimental picks' })).toBeInTheDocument()
    expect(screen.getByText(/not a promise of profit/i)).toBeInTheDocument()
    expect(screen.queryByText('No bet today.')).not.toBeInTheDocument()
    const body = container.textContent ?? ''
    expect(body.indexOf('Arsenal')).toBeLessThan(body.indexOf('Experimental picks'))
    expect(body.indexOf('Experimental picks')).toBeLessThan(body.indexOf('Ajax'))
  })

  it('never shows a stake on an Experimental pick, even if one arrives', async () => {
    serve(day({ experimental: [{ ...experimentalPick, stake_fraction: 0.01 }] }))
    const { container } = renderWithQuery(<BetsPage />)

    expect(await screen.findByText('No stake')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/1\.00% stake/)
  })

  /** The status of the rule as a whole has the same name as the label. */
  it('calls nothing experimental beside a Proven pick', async () => {
    serve({ ...withPicks(), bets: [{ ...pick, evidence: 'proven', shown: true }] })
    const { container } = renderWithQuery(<BetsPage />)

    expect(await screen.findByText('Proven')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/experimental/i)
  })

  it('does not guess the label of a pick from before them', async () => {
    serve(withPicks())
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText('Value pick')).toBeInTheDocument()
    expect(screen.queryByText(/^(Proven|Experimental)$/)).not.toBeInTheDocument()
  })

  /**
   * The whole point of the page. A pick without the caveat claims more than the
   * evidence supports, so it renders above the picks where it cannot be scrolled
   * past on the way to the numbers.
   */
  it('shows the caveat with the picks', async () => {
    serve(withPicks())
    const { container } = renderWithQuery(<BetsPage />)

    expect(await screen.findByText(/we are now testing it live/i)).toBeInTheDocument()

    const body = container.textContent ?? ''
    expect(body.indexOf('five past seasons')).toBeLessThan(body.indexOf('Value pick'))
  })

  it('passes on the API’s own caveat for any other status', async () => {
    serve({ ...withPicks(), selection_rule_status: 'candidate' })
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText(/five seasons of measured value/i)).toBeInTheDocument()
  })

  // The guarantee is the backend's, not the type's. A missing caveat must not
  // take the page down with it.
  it('still renders a pick whose caveat went missing', async () => {
    serve({ ...withPicks(), caveat: null })
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText('Value pick')).toBeInTheDocument()
  })

  /**
   * Only `odds` is takeable; the other three are the evidence for whether taking
   * it is worth anything. Collapsing them would throw that away.
   */
  it('keeps the four prices apart', async () => {
    serve(withPicks())
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText('1.75')).toBeInTheDocument()
    expect(screen.getByText('1.68')).toBeInTheDocument()
    expect(screen.getByText('1.65')).toBeInTheDocument()
    expect(screen.getByText('1.73')).toBeInTheDocument()
  })

  // One from ninety-one checked is the honest frame for one pick.
  it('puts the picks in the context of everything assessed', async () => {
    serve(withPicks())
    const { container } = renderWithQuery(<BetsPage />)

    await screen.findByText('Value pick')
    expect(container.textContent).toMatch(/91/)
    expect(container.textContent).toMatch(/Cleared the rule/)
  })

  /**
   * These come from a price disagreement, not from the model out-predicting the
   * market — `p_used` equals `q_fair` on every row.
   */
  it('never calls a pick a model pick', async () => {
    serve(withPicks())
    const { container } = renderWithQuery(<BetsPage />)

    await screen.findByText('Value pick')
    const body = container.textContent ?? ''
    expect(body).not.toMatch(/model pick/i)
    expect(body).not.toMatch(/ai pick/i)
    expect(body).not.toMatch(/model call/i)
  })

  /**
   * Once a reader knows today produced nothing, the next question is what
   * stopped it — and the API answers that in a field of its own.
   */
  it('names the limit that stopped more picks being taken', async () => {
    serve(day({ binding_constraint: 'daily_exposure_cap' }))
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText(/limited by daily exposure cap/i)).toBeInTheDocument()
  })

  /**
   * `selection_rule` is an untyped object on the wire. Each field is read for
   * what it is rather than trusted to be there, so a partial or oddly-shaped
   * one degrades to less detail instead of a crash.
   */
  it('reports the rule parameters it can actually read', async () => {
    serve({
      ...withPicks(),
      selection_rule: { reference: 'odds_pinnacle', threshold: 0.004, max_per_day: 3 },
    })
    const { container } = renderWithQuery(<BetsPage />)

    await screen.findByText('Value pick')
    expect(container.textContent).toMatch(/benchmark odds_pinnacle/)
    expect(container.textContent).toMatch(/at most 3 a day/)
  })

  it('skips rule parameters that are not the shape they should be', async () => {
    serve({
      ...withPicks(),
      selection_rule: { reference: { nested: true }, threshold: null, max_per_day: 3 },
    })
    const { container } = renderWithQuery(<BetsPage />)

    await screen.findByText('Value pick')
    // "Benchmark" is also a price column and appears in the page's own copy, so
    // this keys on the provenance line's phrasing.
    expect(container.textContent).not.toMatch(/benchmark \w/)
    expect(container.textContent).toMatch(/at most 3 a day/)
  })

  /**
   * The scope moves — it is re-measured upstream — so it travels with the day
   * it was decided under rather than being looked up now.
   */
  it('names the competitions the rule could have picked in', async () => {
    serve(day({ selection_rule_competitions: ['ENG.PL', 'NED.EREDIVISIE'] }))
    const { container } = renderWithQuery(<BetsPage />)

    await screen.findByText('No bet today.')
    expect(container.textContent).toMatch(/Stakes only in: Premier League · Eredivisie/)
  })

  /**
   * `null` is any day synced before the field shipped and says nothing at all;
   * an empty array is a scope of nothing. Rendering them alike would turn the
   * first into a claim nobody made.
   */
  it('says nothing about a scope that was never recorded', async () => {
    serve(day({ selection_rule_competitions: null }))
    const { container } = renderWithQuery(<BetsPage />)

    await screen.findByText('No bet today.')
    expect(container.textContent).not.toMatch(/in scope/i)
  })

  it('states a scope of nothing rather than leaving it blank', async () => {
    serve(day({ selection_rule_competitions: [] }))
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText(/no competition was in the selection rule/i)).toBeInTheDocument()
  })

  it('renders the advisory notice', async () => {
    serve(withPicks())
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText(/no wagers, no funds held/i)).toBeInTheDocument()
  })

  // Below Pro the route answers 402, which is a state the page renders rather
  // than a failure it reports.
  it('offers the upgrade below Pro instead of an error', async () => {
    vi.spyOn(service, 'getBetsToday').mockRejectedValue(
      new AxiosError('Payment required', '402', {} as InternalAxiosRequestConfig, {}, {
        status: 402,
        statusText: '',
        data: {},
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      } as AxiosResponse),
    )
    renderWithQuery(<BetsPage />)

    expect(await screen.findByText(/part of Pro/i)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
