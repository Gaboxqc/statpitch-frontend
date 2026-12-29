import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import SelectionsTable from './SelectionsTable'
import { renderWithQuery } from '../../test/renderWithQuery'
import { competitionsFixture, selectionsFixture } from '../../test/fixtures'
import * as service from '../../services/predictions'
import type { Selection } from '../../types/api'

/** Premier League unless a test says otherwise: priced, and in scope. */
const show = (selections: Selection[] = selectionsFixture, competitionId = 'ENG.PL') =>
  renderWithQuery(<SelectionsTable selections={selections} competitionId={competitionId} />)

beforeEach(() => vi.spyOn(service, 'getCompetitions').mockResolvedValue(competitionsFixture))
afterEach(() => vi.restoreAllMocks())

const rowFor = (name: string | RegExp) => screen.getByRole('row', { name })

describe('SelectionsTable', () => {
  /**
   * Only `odds` is a price anybody can take. Collapsing the four into one would
   * throw away the reader's only evidence for whether taking it is any good, so
   * every one of them keeps a column.
   */
  it('keeps the four prices apart', () => {
    show()

    const row = rowFor(/home win/i)
    expect(within(row).getByText('1.75')).toBeInTheDocument()
    expect(within(row).getByText('1.68')).toBeInTheDocument()
    expect(within(row).getByText('1.65')).toBeInTheDocument()
    expect(within(row).getByText('1.73')).toBeInTheDocument()
  })

  it('names which of them can actually be taken', () => {
    show()
    expect(screen.getByText(/the only one you could take/i)).toBeInTheDocument()
  })

  // Above zero is advice; zero is an assessment that declined to become advice,
  // and the difference is the whole point of the column.
  it('marks only the staked row as a pick', () => {
    show()

    expect(within(rowFor(/home win/i)).getByText('Value pick')).toBeInTheDocument()
    expect(within(rowFor(/^Draw/i)).queryByText('Value pick')).not.toBeInTheDocument()
    expect(screen.getAllByText('Not staked')).toHaveLength(2)
  })

  it('carries the refusal reason on a row that was not staked', () => {
    show()

    expect(within(rowFor(/^Draw/i)).getByTitle(/no edge to take/i)).toBeInTheDocument()
  })

  // `reasons` is `array | null` on the wire even though the sample shows `[]`.
  it('survives a refusal with no reason attached', () => {
    show([{ ...selectionsFixture[1], reasons: null }])

    expect(screen.getByText('Not staked')).toBeInTheDocument()
  })

  /**
   * `model_edge` is 0.0 on every live row, because selections come from a price
   * disagreement rather than the model out-predicting the market. A column of
   * zeroes would invite exactly the reading that is wrong.
   */
  it('gives model edge no column of zeroes', () => {
    show()
    expect(screen.queryByText(/model edge/i)).not.toBeInTheDocument()
  })

  /**
   * These are price disagreements. "Model pick", "AI pick" and "model call" all
   * claim the model beat the market, which is the one thing this data cannot
   * support — `p_used` equals `q_fair` on every row.
   */
  it('never calls a selection a model pick', () => {
    const { container } = show()
    const text = container.textContent ?? ''

    expect(text).not.toMatch(/model pick/i)
    expect(text).not.toMatch(/ai pick/i)
    expect(text).not.toMatch(/model call/i)
  })

  it('reports how many of the priced outcomes were staked', () => {
    const { container } = show()
    // The figures sit in their own spans, so the sentence only reads as one
    // from the element that holds them.
    expect(container.textContent).toMatch(/1 of 3 priced outcomes staked/)
  })

  /**
   * Prices publish per matchday block, so a fixture days out has none. That is
   * an ordinary state and must not read as an error or as a loading spinner.
   */
  /**
   * "0 of 3 staked" is true and reads as a near miss. In a league the rule was
   * never measured on nothing was ever going to be staked, and the prices are
   * evidence rather than a shortlist.
   */
  it('does not count the stakes it was never going to place', async () => {
    show(
      selectionsFixture.map((row) => ({ ...row, stake_fraction: 0 })),
      'NED.EREDIVISIE',
    )

    expect(await screen.findByText(/experimental competition/i)).toBeInTheDocument()
    expect(screen.queryByText(/priced outcomes staked/)).not.toBeInTheDocument()
    // The evidence itself still renders in full.
    expect(screen.getByRole('row', { name: /home win/i })).toBeInTheDocument()
  })

  it('explains an unpriced fixture rather than showing an empty table', () => {
    show([])

    expect(screen.getByText(/no prices published for this fixture yet/i)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  // The rule can be promoted to `fitted` later, and a pick has to keep reading
  // as whatever it was recommended under.
  it('carries the provenance the row was recommended under', () => {
    show()

    expect(screen.getByText(/being tested live/)).toBeInTheDocument()
    expect(screen.getByText(/odds_pinnacle/)).toBeInTheDocument()
  })

  it('shows a later status of the rule as it arrives', () => {
    show(selectionsFixture.map((row) => ({ ...row, selection_rule_status: 'fitted' })))

    expect(screen.getByText(/selection rule: fitted/i)).toBeInTheDocument()
  })

  /** The rule's own status is also called "experimental", which beside a Proven
   *  pick would read as a contradiction. */
  it('labels a Proven pick, and calls nothing around it experimental', () => {
    const { container } = show([
      { ...selectionsFixture[0], evidence: 'proven', shown: true },
      ...selectionsFixture.slice(1),
    ])

    const row = rowFor(/home win/i)
    expect(within(row).getByText('Proven')).toBeInTheDocument()
    expect(within(row).getByText('Value pick')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/experimental/i)
  })

  it('shows an Experimental pick without a stake, even if one arrives', () => {
    show([{ ...selectionsFixture[0], evidence: 'experimental', shown: true, stake_fraction: 0.01 }])

    const row = rowFor(/home win/i)
    expect(within(row).getByText('Experimental')).toBeInTheDocument()
    expect(within(row).getByText('No stake')).toBeInTheDocument()
    expect(within(row).queryByText('Value pick')).not.toBeInTheDocument()
    expect(within(row).queryByText('1.00%')).not.toBeInTheDocument()
  })

  it.each([
    ['recorded but not shown', { evidence: 'experimental', shown: false }],
    ['proven, refused by a quality check', { evidence: 'proven', shown: false }],
  ])('gives no label to a row that is no pick: %s', (_, over) => {
    show([{ ...selectionsFixture[1], ...over }])

    expect(screen.queryByText(/^(Proven|Experimental)$/)).not.toBeInTheDocument()
    expect(screen.getByText('Not staked')).toBeInTheDocument()
  })

  it('says when Pinnacle has no price, and only then', () => {
    const sentence = /pinnacle hasn't priced this match/i
    const { unmount } = show()
    expect(screen.queryByText(sentence)).not.toBeInTheDocument()
    unmount()

    show(
      selectionsFixture.map((row) => ({ ...row, reference_odds: null, stake_fraction: 0 })),
      'UEFA.UECL',
    )
    expect(screen.getByText(sentence)).toBeInTheDocument()
  })

  it('does not guess the label of a pick from before them', () => {
    show()

    expect(within(rowFor(/home win/i)).getByText('Value pick')).toBeInTheDocument()
    expect(screen.queryByText(/^(Proven|Experimental)$/)).not.toBeInTheDocument()
  })
})
