import type { PickTotals } from '../types/api'

/** The minimum is 1,000, so unlike the match counts these need a separator. */
export const thousands = (value: number): string => value.toLocaleString('en-US')

/**
 * The one sentence above the numbers of a label, as `performanceVerdict` is for
 * the predictions: a gain counts only with enough picks *and* once it is larger
 * than its margin of error. The good answer is still not a promise of profit.
 */
export function picksVerdict(totals: PickTotals, minimum: number): string {
  if (totals.picks === 0) return 'No picks recorded yet.'
  if (totals.settled === 0)
    return 'No picks settled yet. The first results appear a few days after the matches are played.'
  if (!totals.minimum_reached || totals.average_gain === null || totals.gain_margin === null)
    return `Too early to judge: ${thousands(totals.settled)} of ${thousands(minimum)} picks.`
  if (Math.abs(totals.average_gain) <= totals.gain_margin) return 'Too close to call.'
  if (totals.average_gain < 0)
    return 'On average, these picks have done worse than the closing price.'
  return 'On average, these picks have beaten the closing price. This doesn’t mean that betting on them makes a profit.'
}
