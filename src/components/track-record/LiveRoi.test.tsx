import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import LiveRoi from './LiveRoi'
import { renderWithQuery } from '../../test/renderWithQuery'
import * as predictions from '../../services/predictions'
import { settledStatsFixture } from '../../test/fixtures'
import type { Basis } from '../../types/api'

afterEach(() => vi.restoreAllMocks())

describe('LiveRoi', () => {
  /** This took the whole pricing page down, and is why the website had to learn
   *  about Experimental picks before the API sent them. */
  it('leaves out a series it has never heard of', async () => {
    vi.spyOn(predictions, 'getStats').mockResolvedValue({
      ...settledStatsFixture,
      roi: [
        ...settledStatsFixture.roi,
        { ...settledStatsFixture.roi[0], basis: 'a_later_one' as Basis },
      ],
    })
    renderWithQuery(<LiveRoi />)

    expect(await screen.findByText('StatPitch rule')).toBeInTheDocument()
    expect(screen.getAllByText(/30-day ROI|No bets settled yet/)).toHaveLength(3)
  })
})
