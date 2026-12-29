import { hasFullDetail } from './entitlement'
import type { Fixture, Selection } from '../types/api'

export type Evidence = 'proven' | 'experimental'

type Labelled = Pick<Selection, 'evidence' | 'shown' | 'stake_fraction'>

/** The label of a pick, or null. A missing or unknown one is never guessed. */
export function evidenceOf({ evidence }: Pick<Selection, 'evidence'>): Evidence | null {
  return evidence === 'proven' || evidence === 'experimental' ? evidence : null
}

/** Whether this is a recommendation. An Experimental pick never is, whatever arrives. */
export function hasStake(row: Labelled): boolean {
  return row.stake_fraction > 0 && evidenceOf(row) !== 'experimental'
}

/** An Experimental pick the day actually shows, not one that failed a quality check. */
export function isExperimentalPick(row: Labelled): boolean {
  return evidenceOf(row) === 'experimental' && row.shown === true
}

/**
 * Whether bookmakers have priced the match and Pinnacle has not. False when the
 * rule was measuring against another book, which these rows say themselves.
 */
export function lacksPinnaclePrice(selections: Selection[]): boolean {
  const priced = selections.filter((row) => row.odds !== null)
  return (
    priced.length > 0 &&
    priced.every(
      (row) => row.reference_odds === null && row.selection_rule_reference === 'odds_pinnacle',
    )
  )
}

/**
 * Whether the match has one. Our model can like the same match on its own terms
 * and size a bet on it, and that stake has to go too: beside an Experimental
 * pick it reads as the stake of that pick.
 */
export function hasExperimentalPick(fixture: Fixture): boolean {
  return hasFullDetail(fixture) && fixture.selections.some(isExperimentalPick)
}
