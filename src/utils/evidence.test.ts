import { describe, expect, it } from 'vitest'
import { evidenceOf, hasStake, isExperimentalPick } from './evidence'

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
})
