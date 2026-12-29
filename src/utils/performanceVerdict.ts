import type { Performance, PerformanceTotals } from '../types/api'

/**
 * The one sentence the public record leads with. A gap counts only once there
 * are enough matches *and* it is larger than its own margin of error; anything
 * else is luck until shown otherwise, and says so.
 *
 * Even the good answer is about accuracy, never about money: a lower error than
 * the closing odds is not a promise that betting on the model pays.
 */
export function performanceVerdict({ total, minimum_matches }: Performance): string {
  if (total === null) return 'The track record isn’t available yet.'
  if (total.matches === 0)
    return 'No matches scored yet. The first scores appear a few days after the matches are played.'
  if (!total.minimum_reached || total.gap === null || total.gap_margin === null)
    return `Too early to judge: ${total.matches_with_odds} of ${minimum_matches} matches.`
  if (Math.abs(total.gap) <= total.gap_margin) return 'Too close to call.'
  if (total.gap > 0) return 'The closing odds have been more accurate than our model.'
  return 'On these matches the model’s error was lower than the closing odds’. This doesn’t mean that betting on it makes a profit.'
}

/**
 * The model's average error on the matches that have closing odds. `log_loss`
 * covers every scored match, so putting it beside `market_log_loss` could
 * disagree with the published gap. The gap is measured on the same matches, so
 * adding it to the market's figure gives the model's own.
 */
export function comparableLogLoss({ market_log_loss, gap }: PerformanceTotals): number | null {
  return market_log_loss === null || gap === null ? null : market_log_loss + gap
}
