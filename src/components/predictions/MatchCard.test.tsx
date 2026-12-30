import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import * as accounts from '../../services/accounts'
import MatchCard from './MatchCard'
import { renderWithQuery } from '../../test/renderWithQuery'
import {
  fixtureFixture,
  freeFixtureFixture,
  pickedFixtureFixture,
  settledFixtureFixture,
  settledTeaserFixture,
  teaserFixtureFixture,
  unpricedFixtureFixture,
} from '../../test/fixtures'

const card = () => screen.getByRole('article')

afterEach(() => vi.restoreAllMocks())

/**
 * The three states used to render as near-identical cards separated by a small
 * chip. Each one now owns the same slot, and only one of them can fill it.
 */
describe('MatchCard states', () => {
  // The market breakdown below also talks about EV and stakes, so the assertions
  // key on the verdict's own phrasing ("4.20% stake"), not on the words.
  it('leads an actionable fixture with the bet, not the confidence ring', () => {
    renderWithQuery(<MatchCard prediction={pickedFixtureFixture} />)

    expect(within(card()).getByText(/%\s*stake$/)).toBeInTheDocument()
    expect(within(card()).queryByText(/^No pick$|^No odds$/)).not.toBeInTheDocument()
    expect(within(card()).queryByText('FT')).not.toBeInTheDocument()
  })

  it('says why a priced fixture carries no bet', () => {
    // Neither strategy took this one: no pick of ours, and every StatPitch row
    // was assessed and refused.
    const refused = {
      ...fixtureFixture,
      selections: fixtureFixture.selections.map((row) => ({ ...row, stake_fraction: 0 })),
    }
    renderWithQuery(<MatchCard prediction={refused} />)

    expect(within(card()).getByText('No pick')).toBeInTheDocument()
    expect(within(card()).queryByText(/%\s*stake$/)).not.toBeInTheDocument()
  })

  /**
   * "No pick" only ever meant ours. Now the list can be narrowed to StatPitch's
   * rule, and a card denying a pick inside that view would contradict the reason
   * it is on screen.
   */
  it('names a StatPitch pick rather than denying one', () => {
    renderWithQuery(<MatchCard prediction={fixtureFixture} />)

    // The detail panel below also marks the staked row, so this keys on the
    // header note's own explanation rather than the shared words.
    expect(within(card()).getByTitle(/StatPitch staked a selection here/i)).toHaveTextContent(
      'Value pick',
    )
    expect(within(card()).queryByText('No pick')).not.toBeInTheDocument()
  })

  // Never priced and priced-but-no-edge are both forecasts, and the reason is
  // the part that differs.
  it('distinguishes a fixture that was never priced', () => {
    renderWithQuery(
      <MatchCard prediction={{ ...unpricedFixtureFixture, competition_id: 'ENG.FA_CUP' }} />,
    )

    expect(within(card()).getByText('No odds')).toBeInTheDocument()
  })

  /**
   * The Eredivisie is served, predicted and priced in full, and a pick there never
   * carries a stake. "No pick" would be a true sentence that reads as a fault.
   */
  it.each(['NED.EREDIVISIE', 'UEFA.UCL', 'UEFA.UEL', 'UEFA.UECL', 'GER.DFB_POKAL'])(
    'never says "no pick" of %s, which it was never going to bet',
    async (id) => {
      renderWithQuery(
        <MatchCard
          prediction={{
            ...fixtureFixture,
            competition_id: id,
            selections: fixtureFixture.selections.map((row) => ({ ...row, stake_fraction: 0 })),
          }}
        />,
      )

      expect(await within(card()).findByText('Experimental competition')).toBeInTheDocument()
      expect(within(card()).queryByText('No pick')).not.toBeInTheDocument()
      expect(within(card()).queryByText('No odds')).not.toBeInTheDocument()
    },
  )

  it.each(['UEFA.UECL', 'GER.DFB_POKAL'])('says when Pinnacle has not priced %s', async (id) => {
    renderWithQuery(
      <MatchCard
        prediction={{
          ...fixtureFixture,
          competition_id: id,
          selections: fixtureFixture.selections.map((row) => ({
            ...row,
            stake_fraction: 0,
            reference_odds: null,
          })),
        }}
      />,
    )

    expect(await within(card()).findByText('No Pinnacle price')).toHaveAttribute(
      'title',
      "Pinnacle hasn't priced this match, so there is no pick.",
    )
  })

  it('names an Experimental pick, without a stake even if one arrives', async () => {
    const [home, ...rest] = fixtureFixture.selections
    renderWithQuery(
      <MatchCard
        prediction={{
          ...fixtureFixture,
          competition_id: 'NED.EREDIVISIE',
          selections: [{ ...home, evidence: 'experimental', shown: true }, ...rest],
        }}
      />,
    )

    expect(await within(card()).findByText('Experimental pick')).toBeInTheDocument()
    expect(within(card()).queryByText(/%\s*stake$/)).not.toBeInTheDocument()
  })

  it('drops the stake of our own bet when the match has an Experimental pick', () => {
    const [home, ...rest] = pickedFixtureFixture.selections
    renderWithQuery(
      <MatchCard
        prediction={{
          ...pickedFixtureFixture,
          selections: [{ ...home, evidence: 'experimental', shown: true }, ...rest],
        }}
      />,
    )

    expect(within(card()).getByText('Experimental pick')).toBeInTheDocument()
    expect(within(card()).getAllByText('No stake').length).toBeGreaterThan(0)
    expect(within(card()).queryByText(/%\s*stake$/)).not.toBeInTheDocument()
  })

  it('leads a played fixture with the result', () => {
    renderWithQuery(<MatchCard prediction={settledFixtureFixture} />)

    expect(within(card()).getByText('3–1')).toBeInTheDocument()
    expect(within(card()).getByText('FT')).toBeInTheDocument()
    // The pick is settled, so it is a verdict rather than an invitation.
    expect(within(card()).queryByText(/%\s*stake$/)).not.toBeInTheDocument()
  })

  it('keeps the model view on every state', () => {
    renderWithQuery(<MatchCard prediction={unpricedFixtureFixture} />)

    expect(within(card()).getAllByText(/home|draw|away/i).length).toBeGreaterThan(0)
  })
})

/**
 * The same card, at the three depths the API will actually hand it over. What
 * matters here is that the missing parts are absent rather than rendered as
 * blanks, dashes or zeroes — a withheld number and a measured zero must never
 * look alike.
 */
describe('MatchCard across the payload shapes', () => {
  it('still names both clubs when the prediction is withheld', () => {
    renderWithQuery(<MatchCard prediction={teaserFixtureFixture} />)

    expect(within(card()).getByText('Atlético de Madrid')).toBeInTheDocument()
    expect(within(card()).getByText('Málaga')).toBeInTheDocument()
  })

  it('shows no probability and no xG on a teaser', () => {
    renderWithQuery(<MatchCard prediction={teaserFixtureFixture} />)

    expect(within(card()).queryByText(/xG/)).not.toBeInTheDocument()
    expect(within(card()).queryByText(/%$/)).not.toBeInTheDocument()
  })

  // The slot has to say something, or the card reads as one that failed to load.
  it('says the prediction is locked rather than leaving the verdict empty', () => {
    vi.spyOn(accounts, 'getMe').mockReturnValue(new Promise(() => null))
    renderWithQuery(<MatchCard prediction={teaserFixtureFixture} />)

    expect(within(card()).getByText('Locked')).toBeInTheDocument()
  })

  // Once it is known who is asking, the same slot becomes the way out of it.
  it('turns the locked slot into the way out once the session is known', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    renderWithQuery(<MatchCard prediction={teaserFixtureFixture} />)

    expect(await within(card()).findByRole('link', { name: /sign up free/i })).toBeInTheDocument()
  })

  // Both answers are about the market, and a teaser has no market to describe.
  it('offers no explanation for a missing pick it cannot see', () => {
    renderWithQuery(<MatchCard prediction={teaserFixtureFixture} />)

    expect(within(card()).queryByText(/^No pick$|^No odds$/)).not.toBeInTheDocument()
  })

  it('shows the 1X2 call on a free fixture but still no xG', () => {
    renderWithQuery(<MatchCard prediction={freeFixtureFixture} />)

    expect(within(card()).getAllByText(/%$/).length).toBeGreaterThan(0)
    expect(within(card()).queryByText(/xG/)).not.toBeInTheDocument()
    expect(within(card()).queryByText('Locked')).not.toBeInTheDocument()
  })

  // The result is public on every shape; the pick published against it is not.
  it('gives a played teaser its score and no verdict on the pick', () => {
    renderWithQuery(<MatchCard prediction={settledTeaserFixture} />)

    expect(within(card()).getByText('2–0')).toBeInTheDocument()
    expect(within(card()).getByText('FT')).toBeInTheDocument()
    expect(within(card()).queryByText(/^Won$|^Lost$/)).not.toBeInTheDocument()
  })

  it('does settle the pick when the payload carried one', () => {
    renderWithQuery(<MatchCard prediction={settledFixtureFixture} />)

    expect(within(card()).getByText(/^Won$|^Lost$/)).toBeInTheDocument()
  })

  // Both layouts are in the page, and the stylesheet keeps one: beside the
  // verdict from `lg` up, under the teams below it.
  it('shows the chances once at every screen width', () => {
    renderWithQuery(<MatchCard prediction={fixtureFixture} />)

    const rows = within(card())
      .getAllByText('Draw', { selector: 'p.eyebrow' })
      .map((label) => label.parentElement?.parentElement)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveClass('hidden', 'lg:flex')
    expect(rows[1]).toHaveClass('grid', 'lg:hidden')
  })

  it('keeps the full card intact', () => {
    renderWithQuery(<MatchCard prediction={fixtureFixture} />)

    expect(within(card()).getAllByText(/xG/).length).toBe(2)
  })
})
