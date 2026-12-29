import { describe, expect, it } from 'vitest'
import { evidenceOf, hasStake, isExperimentalPick, lacksPinnaclePrice } from './evidence'
import { selectionsFixture } from '../test/fixtures'

describe('evidence', () => {
  it.each([undefined, null, 'legacy', 'PROVEN', ''])(
    'never guesses a label from %s',
    (evidence) => {
      expect(evidenceOf({ evidence })).toBeNull()
    },
  )

  it('never lets an Experimental pick have a stake', () => {
    expect(hasStake({ evidence: 'experimental', shown: true, stake_fraction: 0.01 })).toBe(false)
    expect(hasStake({ evidence: 'proven', shown: true, stake_fraction: 0.01 })).toBe(true)
    // From before the labels: still a recommendation, only without one.
    expect(hasStake({ evidence: null, shown: null, stake_fraction: 0.01 })).toBe(true)
  })

  it('counts only an Experimental pick that is shown', () => {
    const row = { evidence: 'experimental', stake_fraction: 0 }
    expect(isExperimentalPick({ ...row, shown: true })).toBe(true)
    expect(isExperimentalPick({ ...row, shown: false })).toBe(false)
    expect(isExperimentalPick({ ...row, shown: undefined })).toBe(false)
  })

  it('says Pinnacle is missing only when other bookmakers have a price', () => {
    const without = selectionsFixture.map((row) => ({ ...row, reference_odds: null }))
    expect(lacksPinnaclePrice(without)).toBe(true)
    expect(lacksPinnaclePrice(selectionsFixture)).toBe(false)
    // One outcome is enough to know that Pinnacle has the match.
    expect(lacksPinnaclePrice([selectionsFixture[0], ...without.slice(1)])).toBe(false)
    expect(lacksPinnaclePrice(without.map((row) => ({ ...row, odds: null })))).toBe(false)
    expect(lacksPinnaclePrice([])).toBe(false)
  })

  it('does not blame Pinnacle when the rule measures against another book', () => {
    const other = selectionsFixture.map((row) => ({
      ...row,
      reference_odds: null,
      selection_rule_reference: 'odds_bfe',
    }))
    expect(lacksPinnaclePrice(other)).toBe(false)
  })
})
