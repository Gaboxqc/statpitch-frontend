import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import FixturePage from './FixturePage'
import { renderWithQuery } from '../test/renderWithQuery'
import * as service from '../services/predictions'
import {
  competitionsFixture,
  fixtureFixture,
  freeFixtureFixture,
  teaserFixtureFixture,
} from '../test/fixtures'
import type { Fixture } from '../types/api'

async function openMatch(fixture: Fixture) {
  vi.spyOn(service, 'getFixture').mockResolvedValue(fixture)
  renderWithQuery(
    <Routes>
      <Route path={'/fixture/:id'} element={<FixturePage />} />
    </Routes>,
    { route: `/fixture/${fixture.id}` },
  )
  await screen.findByRole('heading', { level: 1 })
}

/** The class names of an element and everything around it. */
function classesAround(element: HTMLElement): string[] {
  const classes: string[] = []
  for (let node: HTMLElement | null = element; node; node = node.parentElement)
    classes.push(...node.classList)
  return classes
}

beforeEach(() => vi.spyOn(service, 'getCompetitions').mockResolvedValue(competitionsFixture))
afterEach(() => vi.restoreAllMocks())

describe('FixturePage', () => {
  // The tests load no stylesheet, so a chance hidden at one screen width still
  // counts as visible here. The class that hides it is what can be checked.
  it.each([
    ['a full prediction', fixtureFixture],
    ['a match unlocked on a free account', freeFixtureFixture],
  ])('shows the three chances at every screen width for %s', async (_, fixture) => {
    await openMatch(fixture)

    for (const [label, chance] of [
      ['Home', '72.83%'],
      ['Draw', '17.36%'],
      ['Away', '9.81%'],
    ]) {
      const tile = screen.getByText(label, { selector: 'p.eyebrow' })
      expect(tile.parentElement).toHaveTextContent(`${label}${chance}`)
      expect(classesAround(tile).filter((name) => /(^|:)hidden$/.test(name))).toEqual([])
    }
  })

  it('shows no chances for a locked match', async () => {
    await openMatch(teaserFixtureFixture)

    expect(screen.getByText('The prediction for this fixture is locked.')).toBeInTheDocument()
    expect(screen.queryByText('Draw')).not.toBeInTheDocument()
  })
})
