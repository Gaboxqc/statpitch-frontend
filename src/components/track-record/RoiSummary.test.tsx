import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import RoiSummary from './RoiSummary'
import { emptyStatsFixture, settledStatsFixture, withExperimental } from '../../test/fixtures'

describe('RoiSummary', () => {
  it('shows every strategy rather than one blended figure', () => {
    render(<RoiSummary roi={settledStatsFixture.roi} />)

    expect(screen.getByRole('heading', { name: '1X2 only' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'All markets' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'StatPitch rule' })).toBeInTheDocument()
  })

  /**
   * Only the 1X2 family carries a price, so those two strategies pick the same
   * bet and their columns match. Left unexplained it reads as a bug, or invites
   * a comparison there is no basis for.
   */
  it('says why two of the three read identically', () => {
    render(<RoiSummary roi={settledStatsFixture.roi} />)

    expect(screen.getByText(/will read the same until/i)).toBeInTheDocument()
  })

  it('treats roi_pct as an already-scaled percentage', () => {
    render(<RoiSummary roi={settledStatsFixture.roi} />)

    // 1X2: +45.0 over the week, -11.25 over the month.
    expect(screen.getByText('+45.0%')).toBeInTheDocument()
    expect(screen.getByText('-11.3%')).toBeInTheDocument()
  })

  // An unmeasured window rendered as 0.0% would claim a result nobody took.
  it('distinguishes an empty window from break-even', () => {
    render(<RoiSummary roi={emptyStatsFixture.roi} />)

    // Three strategies, two windows each.
    expect(screen.getAllByText('—')).toHaveLength(6)
    expect(screen.getAllByText(/no bets settled yet/i)).toHaveLength(6)
    expect(screen.queryByText('+0.0%')).not.toBeInTheDocument()
  })

  it('gives Experimental picks a box once one has settled, and not before', () => {
    const { rerender } = render(<RoiSummary roi={withExperimental(0).roi} />)
    expect(screen.queryByRole('heading', { name: 'Experimental' })).not.toBeInTheDocument()

    rerender(<RoiSummary roi={withExperimental(1).roi} />)
    expect(screen.getByRole('heading', { name: 'Experimental' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'StatPitch rule' })).toBeInTheDocument()
  })

  it('reports the bets behind each figure', () => {
    render(<RoiSummary roi={settledStatsFixture.roi} />)
    expect(screen.getByText(/8 bets · 3 won/)).toBeInTheDocument()
  })
})

describe('RoiSummary sample size', () => {
  // +14.2% off twelve bets used to render exactly like +14.2% off four hundred.
  it('marks a figure that has too few bets behind it', () => {
    render(<RoiSummary roi={settledStatsFixture.roi} />)
    expect(screen.getAllByText('Provisional').length).toBeGreaterThan(0)
  })

  it('drops the marker once the sample is worth reading', () => {
    const bulked = settledStatsFixture.roi.map((entry) => ({
      ...entry,
      week: { ...entry.week, bets: 40, wins: 22 },
      month: { ...entry.month, bets: 120, wins: 61 },
    }))
    render(<RoiSummary roi={bulked} />)

    expect(screen.queryByText('Provisional')).not.toBeInTheDocument()
  })
})
