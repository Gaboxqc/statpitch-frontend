import { describe, expect, it } from 'vitest'
import { comparableLogLoss, performanceVerdict } from './performanceVerdict'
import { emptyTotalsFixture, performanceFixture, totalsFixture } from '../test/fixtures'
import type { PerformanceTotals } from '../types/api'

const verdict = (total: PerformanceTotals | null) =>
  performanceVerdict({ ...performanceFixture, total })

const judged = (gap: number, gap_margin: number | null = 0.0115) =>
  verdict({ ...totalsFixture, matches_with_odds: 450, minimum_reached: true, gap, gap_margin })

describe('performanceVerdict', () => {
  it('tells a missing copy from a copy with nothing scored', () => {
    expect(verdict(null)).toMatch(/isn’t available yet/)
    expect(verdict(emptyTotalsFixture)).toMatch(/no matches scored yet/i)
  })

  it('refuses to judge at 449 matches, however large the gap', () => {
    expect(verdict({ ...totalsFixture, matches_with_odds: 449, gap: 0.5 })).toBe(
      'Too early to judge: 449 of 450 matches.',
    )
  })

  it('counts only matches with closing odds towards the minimum', () => {
    expect(verdict({ ...emptyTotalsFixture, matches: 600, log_loss: 1 })).toBe(
      'Too early to judge: 0 of 450 matches.',
    )
  })

  it('judges from 450', () => {
    expect(judged(0.012)).toBe('The closing odds have been more accurate than our model.')
    expect(judged(0.005)).toBe('Too close to call.')
  })

  it.each([0.0115, -0.0115])('calls a gap equal to its margin (%s) too close', (gap) => {
    expect(judged(gap)).toBe('Too close to call.')
  })

  // The rule in AGENTS.md: never claim that users will profit.
  it('reports a better model without promising money', () => {
    expect(judged(-0.012)).toMatch(/error was lower.*doesn’t mean.*profit/)
  })

  it('does not judge without a margin', () => {
    expect(judged(0.5, null)).toMatch(/too early/i)
  })
})

describe('comparableLogLoss', () => {
  it('is the market plus the gap, not the average over every match', () => {
    expect(comparableLogLoss(totalsFixture)).toBeCloseTo(0.992, 10)
  })

  it('is missing when nothing had closing odds', () => {
    expect(comparableLogLoss(emptyTotalsFixture)).toBeNull()
  })
})
