import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { screen } from '@testing-library/react'
import FixtureDetail from './FixtureDetail'
import { renderWithQuery } from '../../test/renderWithQuery'
import * as service from '../../services/predictions'
import { competitionsFixture, fixtureFixture, teaserFixtureFixture } from '../../test/fixtures'
import type { Fixture } from '../../types/api'

const TEXT =
  'Atlético de Madrid are the favourites with a 73% chance to win. Playing at home favours Atlético de Madrid.'

const renderDetail = (fixture: Fixture) =>
  renderWithQuery(<FixtureDetail fixture={fixture} isOpened={true} />)

const heading = () => screen.queryByRole('heading', { name: /why the model thinks so/i })
const byAi = () => screen.queryByText(/written by ai/i)

beforeEach(() => vi.spyOn(service, 'getCompetitions').mockResolvedValue(competitionsFixture))
afterEach(() => vi.restoreAllMocks())

describe('the written explanation', () => {
  it('shows a text by the AI model and says who wrote it', () => {
    renderDetail({ ...fixtureFixture, explanation_text: TEXT, explanation_source: 'llm' })

    expect(heading()).toBeInTheDocument()
    expect(screen.getByText(TEXT)).toBeInTheDocument()
    expect(byAi()).toBeInTheDocument()
  })

  it('does not call the template AI', () => {
    renderDetail({ ...fixtureFixture, explanation_text: TEXT, explanation_source: 'template' })

    expect(screen.getByText(TEXT)).toBeInTheDocument()
    expect(byAi()).not.toBeInTheDocument()
  })

  it.each([
    ['null', { explanation_text: null, explanation_source: null }],
    ['absent, as before the API sends it', {}],
  ])('shows nothing when the text is %s', (_, fields) => {
    renderDetail({ ...fixtureFixture, ...fields })

    expect(heading()).not.toBeInTheDocument()
    expect(byAi()).not.toBeInTheDocument()
  })

  // A free account that unlocked the match: the three chances and nothing about prices.
  it('is there for an unlocked match on a free account', () => {
    renderDetail({
      ...teaserFixtureFixture,
      locked: false,
      home_win_prob: 0.73,
      draw_prob: 0.17,
      away_win_prob: 0.1,
      explanation_text: TEXT,
      explanation_source: 'llm',
    })

    expect(screen.getByText(TEXT)).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /what drove this prediction/i }),
    ).not.toBeInTheDocument()
  })

  it('stays hidden on a locked match, even if a text arrives by mistake', () => {
    renderDetail({ ...teaserFixtureFixture, explanation_text: TEXT } as Fixture)

    expect(heading()).not.toBeInTheDocument()
  })

  it('shows markup in the text as characters', () => {
    const markup = '<img src=x onerror=alert(1)> <b>bold</b>'
    const { container } = renderDetail({
      ...fixtureFixture,
      explanation_text: markup,
      explanation_source: 'llm',
    })

    expect(screen.getByText(markup)).toBeInTheDocument()
    expect(container.querySelector('img[src="x"], b')).toBeNull()
  })
})
