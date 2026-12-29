import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { AxiosError } from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import TrackRecordPage from './TrackRecordPage'
import { renderWithQuery } from '../test/renderWithQuery'
import * as accounts from '../services/accounts'
import * as admin from '../services/admin'
import * as predictions from '../services/predictions'
import {
  competitionsFixture,
  performanceFixture,
  settledBetFixture,
  settledStatsFixture,
  withExperimental,
} from '../test/fixtures'
import type { SettledBet, Stats } from '../types/api'
import type { Account } from '../types/account'

const READER: Account = {
  email: 'reader@example.com',
  tier: 'free',
  tier_expires_at: null,
  trial_used: false,
  email_verified: false,
  last_login_at: null,
  csrf_token: 'issued-token',
}

function mockSession(account: Account | null) {
  vi.spyOn(accounts, 'getMe').mockResolvedValue(account)
  vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)
}

function apiError(status: number, detail: string): AxiosError {
  const config = {} as InternalAxiosRequestConfig
  return new AxiosError('failed', String(status), config, {}, {
    status,
    statusText: '',
    data: { detail },
    headers: {},
    config,
  } as AxiosResponse)
}

/** Every route this page reads is Pro, so below Pro they all refuse together. */
function mockPaywalled() {
  mockSession(READER)
  vi.spyOn(predictions, 'getStats').mockRejectedValue(
    apiError(402, 'This is a Pro feature. Upgrade to see it.'),
  )
  vi.spyOn(predictions, 'getLedger').mockRejectedValue(
    apiError(402, 'This is a Pro feature. Upgrade to see it.'),
  )
}

beforeEach(() => {
  vi.spyOn(predictions, 'getPerformance').mockResolvedValue(performanceFixture)
  vi.spyOn(predictions, 'getCompetitions').mockResolvedValue([])
})
afterEach(() => vi.restoreAllMocks())

describe('TrackRecordPage for a visitor', () => {
  it('shows the totals, and one box about what Pro adds', async () => {
    mockSession(null)
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByText(/too early to judge: 37 of 450/i)).toBeInTheDocument()
    expect(await screen.findByText(/settled record is part of pro/i)).toBeInTheDocument()
  })

  it('never asks the Pro routes', async () => {
    mockSession(null)
    const stats = vi.spyOn(predictions, 'getStats')
    const ledger = vi.spyOn(predictions, 'getLedger')
    renderWithQuery(<TrackRecordPage />)

    await screen.findByText(/settled record is part of pro/i)
    expect(stats).not.toHaveBeenCalled()
    expect(ledger).not.toHaveBeenCalled()
  })
})

describe('TrackRecordPage below Pro', () => {
  it('answers the paywall once rather than section by section', async () => {
    mockPaywalled()
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByText(/settled record is part of pro/i)).toBeInTheDocument()
    expect(screen.getAllByText(/part of pro/i)).toHaveLength(1)
  })

  // A paid route refusing is a fact about the plan, not a failure to load, and
  // an alert would tell the reader something has gone wrong when nothing has.
  it('does not report it as an error', async () => {
    mockPaywalled()
    renderWithQuery(<TrackRecordPage />)

    await screen.findByText(/settled record is part of pro/i)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText(/couldn't load/i)).not.toBeInTheDocument()
  })

  it('keeps the page’s own explanation of what the record is', async () => {
    mockPaywalled()
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByRole('heading', { name: /track record/i })).toBeInTheDocument()
  })
})

describe('TrackRecordPage and the pick labels', () => {
  const settled = (basis: 'rule' | 'experimental', count: number) =>
    Array.from({ length: count }, (_, id) => ({ ...settledBetFixture, id, basis }))

  function mockPro(stats: Stats, items: SettledBet[]) {
    mockSession({ ...READER, tier: 'pro' })
    vi.spyOn(predictions, 'getStats').mockResolvedValue(stats)
    vi.spyOn(predictions, 'getLedger').mockResolvedValue({ items, total: items.length })
  }

  it('shows a visitor how the picks did, each label apart', async () => {
    mockSession(null)
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByRole('region', { name: 'Proven picks' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Experimental picks' })).toBeInTheDocument()
  })

  it('works with an API that has no picks yet', async () => {
    mockSession(null)
    vi.spyOn(predictions, 'getPerformance').mockResolvedValue({
      ...performanceFixture,
      picks: undefined,
    })
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByText(/too early to judge: 37 of 450/i)).toBeInTheDocument()
    expect(screen.queryByText(/betting picks/i)).not.toBeInTheDocument()
  })

  /** The chart pools every bet it is given, so the two labels would be added up. */
  it('keeps Experimental picks out of the calibration chart', async () => {
    mockPro(settledStatsFixture, [...settled('rule', 12), ...settled('experimental', 12)])
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByText('12 of 20')).toBeInTheDocument()
  })

  it('offers the Experimental filter only once the API has the series', async () => {
    mockPro(settledStatsFixture, [])
    const { unmount } = renderWithQuery(<TrackRecordPage />)
    const strategies = await screen.findByRole('combobox', { name: /strategy/i })
    await screen.findByRole('heading', { name: 'StatPitch rule' })
    expect(within(strategies).queryByRole('option', { name: 'Experimental' })).toBeNull()
    unmount()

    mockPro(withExperimental(0), [])
    renderWithQuery(<TrackRecordPage />)
    expect(await screen.findByRole('option', { name: 'Experimental' })).toBeInTheDocument()
  })
})

describe('TrackRecordPage on Pro', () => {
  it('still reports a genuine failure as one', async () => {
    mockSession({ ...READER, tier: 'pro' })
    vi.spyOn(predictions, 'getStats').mockRejectedValue(apiError(502, 'Upstream is unreachable.'))
    vi.spyOn(predictions, 'getLedger').mockResolvedValue({ items: [], total: 0 })
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText(/part of pro/i)).not.toBeInTheDocument()
  })

  it('shows the record when the API hands it over', async () => {
    mockSession({ ...READER, tier: 'pro' })
    vi.spyOn(predictions, 'getStats').mockResolvedValue(settledStatsFixture)
    vi.spyOn(predictions, 'getLedger').mockResolvedValue({ items: [], total: 0 })
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByText(/return on investment/i)).toBeVisible()
    expect(screen.queryByText(/part of pro/i)).not.toBeInTheDocument()
  })

  it('keeps the settled record when the public totals fail', async () => {
    mockSession({ ...READER, tier: 'pro' })
    vi.spyOn(predictions, 'getPerformance').mockRejectedValue(apiError(500, 'Broken.'))
    vi.spyOn(predictions, 'getStats').mockResolvedValue(settledStatsFixture)
    vi.spyOn(predictions, 'getLedger').mockResolvedValue({ items: [], total: 0 })
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findByText(/no settled bets match/i)).toBeInTheDocument()
    expect(await screen.findAllByRole('alert')).toHaveLength(1)
  })

  it('keeps the public totals when the settled record fails', async () => {
    mockSession({ ...READER, tier: 'pro' })
    vi.spyOn(predictions, 'getStats').mockRejectedValue(apiError(502, 'Down.'))
    vi.spyOn(predictions, 'getLedger').mockRejectedValue(apiError(502, 'Down.'))
    renderWithQuery(<TrackRecordPage />)

    expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
    expect(screen.getByText(/too early to judge: 37 of 450/i)).toBeInTheDocument()
  })

  /**
   * The ledger holds settled bets. A competition without prices cannot put one
   * there, so offering it is a filter guaranteed to come back empty — which reads
   * as a hole in the record. The Eredivisie can, with an Experimental pick.
   */
  it('offers only competitions a settled bet could have come from', async () => {
    mockSession({ ...READER, tier: 'pro' })
    vi.spyOn(predictions, 'getStats').mockResolvedValue(settledStatsFixture)
    vi.spyOn(predictions, 'getLedger').mockResolvedValue({ items: [], total: 0 })
    vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
    renderWithQuery(<TrackRecordPage />)

    const select = await screen.findByRole('combobox', { name: /competition/i })
    expect(await within(select).findByRole('option', { name: 'Süper Lig' })).toBeInTheDocument()
    expect(within(select).getByRole('option', { name: 'Eredivisie' })).toBeInTheDocument()
    expect(
      within(select).queryByRole('option', { name: 'Champions League' }),
    ).not.toBeInTheDocument()
  })
})
