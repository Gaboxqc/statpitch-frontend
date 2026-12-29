import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import PickRecords from './PickRecords'
import { renderWithQuery } from '../../test/renderWithQuery'
import * as predictions from '../../services/predictions'
import { performanceFixture } from '../../test/fixtures'

afterEach(() => vi.restoreAllMocks())

describe('PickRecords', () => {
  it('shows each label with its own numbers, and no total', async () => {
    vi.spyOn(predictions, 'getPerformance').mockResolvedValue(performanceFixture)
    const { container } = renderWithQuery(<PickRecords />)

    const proven = await screen.findByRole('region', { name: 'Proven picks' })
    expect(proven).toHaveTextContent('Too early to judge: 12 of 1,000 picks.')
    expect(proven).toHaveTextContent('+0.61% ± 2.13%')
    expect(proven).toHaveTextContent('-1.42 units (-11.8%)')
    const experimental = screen.getByRole('region', { name: 'Experimental picks' })
    expect(experimental).toHaveTextContent('No picks recorded yet.')
    // Nothing settled is not a gain of zero.
    expect(within(experimental).queryByText(/average gain/i)).not.toBeInTheDocument()
    expect(container.textContent).not.toMatch(/total|combined/i)
  })

  it('shows nothing until there is a copy of the picks', async () => {
    const answer = vi
      .spyOn(predictions, 'getPerformance')
      .mockResolvedValue({ ...performanceFixture, picks: null })
    const { container } = renderWithQuery(<PickRecords />)

    await vi.waitFor(() => expect(answer).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})
