import type { Basis, BasisRoi } from '../types/api'

/**
 * The strategies, in the order they are always shown.
 *
 * Enumerated once because the compiler cannot check an array the way it checks
 * a `Record<Basis, …>` — the curve builder and the URL guard both listed two
 * bases and went on compiling when a third arrived.
 */
export const BASES: Basis[] = ['1x2', 'overall', 'rule', 'experimental']

/** Short form, for a table cell or a chart legend. */
export const BASIS_LABELS: Record<Basis, string> = {
  '1x2': '1X2',
  overall: 'Overall',
  rule: 'Rule',
  experimental: 'Experimental',
}

/** What each strategy actually is, wherever there is room to say it. */
export const BASIS_DETAIL: Record<Basis, { title: string; blurb: string }> = {
  '1x2': { title: '1X2 only', blurb: 'Our best home, draw or away pick.' },
  overall: {
    title: 'All markets',
    /**
     * Every market the model prices — which today means 1X2 and nothing else,
     * because over/under and both-teams-to-score carry no price to bet into.
     * So this reads the same as `1x2` until totals ship upstream, and saying it
     * covers them would promise a reach the strategy does not have.
     */
    blurb: 'Our best pick across every priced market. Only 1X2 carries a price today.',
  },
  rule: {
    title: 'StatPitch rule',
    blurb: "StatPitch's own pick, taken where a book's price disagrees with the benchmark.",
  },
  experimental: {
    title: 'Experimental',
    blurb: 'The same rule in competitions where it has no evidence yet. Never a recommended stake.',
  },
}

/**
 * The returns worth a box, in their fixed order. Experimental picks are rare, so
 * theirs waits for a settled one instead of standing empty for months. A series
 * this version has never heard of is left out rather than breaking the page.
 */
export function visibleRoi(roi: BasisRoi[]): BasisRoi[] {
  return BASES.flatMap((basis) => roi.filter((entry) => entry.basis === basis)).filter(
    (entry) => entry.basis !== 'experimental' || entry.month.bets > 0,
  )
}
