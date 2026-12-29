import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import PublicRecord from './PublicRecord'
import { renderWithQuery } from '../../test/renderWithQuery'
import * as predictions from '../../services/predictions'
import { COLD_START_HINT_MS } from '../../services/api'
import { emptyTotalsFixture, performanceFixture } from '../../test/fixtures'
import type { Performance } from '../../types/api'

const answer = (performance: Partial<Performance> = {}) =>
  vi
    .spyOn(predictions, 'getPerformance')
    .mockResolvedValue({ ...performanceFixture, ...performance })

/** The value under one label of the figures row. */
const figure = (label: RegExp) => screen.getByText(label).nextElementSibling

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('PublicRecord', () => {
  it('says it is loading, and explains a long wait', () => {
    vi.useFakeTimers()
    vi.spyOn(predictions, 'getPerformance').mockReturnValue(new Promise(() => null))
    renderWithQuery(<PublicRecord />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading the track record')
    act(() => vi.advanceTimersByTime(COLD_START_HINT_MS))
    expect(screen.getByRole('status')).toHaveTextContent('Still loading the track record.')
  })

  it('reports a failure without inventing numbers', async () => {
    vi.spyOn(predictions, 'getPerformance').mockRejectedValue(new Error('Broken.'))
    renderWithQuery(<PublicRecord />)

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText(/matches scored/i)).not.toBeInTheDocument()
  })

  it('shows no figures while nothing is scored', async () => {
    answer({ total: emptyTotalsFixture, by_competition: [] })
    renderWithQuery(<PublicRecord />)

    expect(await screen.findByText(/no matches scored yet/i)).toBeInTheDocument()
    expect(screen.queryByText(/average error/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText(/updated/i)).toBeInTheDocument()
  })

  it('says when there has never been a copy', async () => {
    answer({ total: null, updated_at: null, minimum_matches: null, by_competition: [] })
    renderWithQuery(<PublicRecord />)

    expect(await screen.findByText(/isn’t available yet/i)).toBeInTheDocument()
    expect(screen.queryByText(/updated/i)).not.toBeInTheDocument()
  })

  it('shows figures that agree with each other', async () => {
    answer()
    renderWithQuery(<PublicRecord />)

    expect(await screen.findByText(/too early to judge/i)).toBeInTheDocument()
    expect(figure(/^matches scored$/i)).toHaveTextContent('39')
    expect(figure(/our model’s average error/i)).toHaveTextContent('0.9920')
    expect(figure(/closing odds’ average error/i)).toHaveTextContent('0.9800')
    expect(figure(/^difference ±/i)).toHaveTextContent('+0.0120 ± 0.0402')
  })

  it('marks every competition that has too few matches', async () => {
    answer()
    renderWithQuery(<PublicRecord />)

    const league = await screen.findByRole('row', { name: /premier league/i })
    expect(within(league).getByText('Too few matches')).toBeInTheDocument()
    // One match has no margin of error, and an unknown margin is not a zero one.
    const single = screen.getByRole('row', { name: /serie a/i })
    expect(within(single).getByText('-0.0500')).toBeInTheDocument()
    expect(single).not.toHaveTextContent('±')
  })

  it('drops the mark once a competition has enough', async () => {
    answer({
      by_competition: [{ ...performanceFixture.by_competition[0], minimum_reached: true }],
    })
    renderWithQuery(<PublicRecord />)

    expect(await screen.findByRole('row', { name: /premier league/i })).toBeInTheDocument()
    expect(screen.queryByText('Too few matches')).not.toBeInTheDocument()
  })
})
