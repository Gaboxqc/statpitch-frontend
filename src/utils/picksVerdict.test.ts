import { describe, expect, it } from 'vitest'
import { picksVerdict } from './picksVerdict'
import type { PickTotals } from '../types/api'

const totals = (over: Partial<PickTotals> = {}): PickTotals => ({
  picks: 1200,
  settled: 1000,
  average_gain: 0.006,
  gain_margin: 0.005,
  profit_units: 4,
  average_return: 0.004,
  minimum_reached: true,
  ...over,
})
const verdict = (over: Partial<PickTotals> = {}) => picksVerdict(totals(over), 1000)

describe('picksVerdict', () => {
  it('tells no picks from none settled', () => {
    expect(verdict({ picks: 0, settled: 0 })).toBe('No picks recorded yet.')
    expect(verdict({ picks: 3, settled: 0 })).toMatch(/no picks settled yet/i)
  })

  it('judges nothing at 999 picks, and something at 1,000', () => {
    expect(verdict({ settled: 999, minimum_reached: false })).toBe(
      'Too early to judge: 999 of 1,000 picks.',
    )
    expect(verdict()).toMatch(/have beaten the closing price/i)
  })

  it('never promises a profit', () => {
    expect(verdict()).toMatch(/doesn’t mean that betting on them makes a profit/i)
  })

  it('calls a gain inside its margin, or equal to it, too close', () => {
    expect(verdict({ average_gain: 0.004 })).toBe('Too close to call.')
    expect(verdict({ average_gain: 0.005 })).toBe('Too close to call.')
    expect(verdict({ average_gain: -0.005 })).toBe('Too close to call.')
  })

  it('says so when the picks did worse', () => {
    expect(verdict({ average_gain: -0.02 })).toMatch(/worse than the closing price/i)
  })

  it('treats an unknown margin as unknown, not as zero', () => {
    expect(verdict({ gain_margin: null })).toMatch(/too early to judge/i)
  })
})
