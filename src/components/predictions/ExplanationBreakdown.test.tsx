import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import ExplanationBreakdown from './ExplanationBreakdown'
import type { Explanation, PredictionReason } from '../../types/api'

/** Ipswich v Chelsea, 30 December 2026: the match whose old bars misled. */
const reasons: PredictionReason[] = [
  { signal: 'odds', favours: 'away', multiplier: 1.587 },
  { signal: 'goals', favours: 'away', multiplier: 1.218 },
  { signal: 'home_advantage', favours: 'home', multiplier: 1.185 },
  { signal: 'other', favours: 'away', multiplier: 1.0001 },
]

const explanation: Explanation = {
  units: 'log goal rate',
  reasons,
  home: [{ feature: 'rating_goals_own', feature_value: 0.1, contribution: 0.12, multiplier: 1.12 }],
  away: [{ feature: 'rating_goals_own', feature_value: 0.4, contribution: 0.36, multiplier: 1.44 }],
}

const show = (value: Explanation | null) =>
  render(
    <ExplanationBreakdown
      explanation={value}
      homeTeam={'Ipswich Town FC'}
      awayTeam={'Chelsea FC'}
    />,
  )

const row = (label: string) => screen.getByText(label).closest('li') as HTMLElement
const barOf = (label: string) => row(label).querySelector('span[style]') as HTMLElement

describe('ExplanationBreakdown', () => {
  it('draws each bar toward the club it helps, and says which club that is', () => {
    show(explanation)

    // Home on the left, away on the right, as on the rest of the page.
    expect(barOf('Playing at home').style.right).toBe('50%')
    expect(within(row('Playing at home')).getByText('helps Ipswich Town')).toBeInTheDocument()

    expect(barOf('Goals scored and conceded').style.left).toBe('50%')
    expect(within(row('Goals scored and conceded')).getByText('helps Chelsea')).toBeInTheDocument()
  })

  /**
   * Those lists said "goals rating ×1.12" for a club expected to lose. The API
   * still sends them, also on matches synced before it sent `reasons`.
   */
  it.each([
    ['are missing', { ...explanation, reasons: undefined }],
    ['are empty', { ...explanation, reasons: [] }],
    ['are withheld with everything else', null],
  ])('shows nothing when the reasons %s, never the old lists', (_, value) => {
    const { container } = show(value)
    expect(container).toBeEmptyDOMElement()
  })

  it('never draws the old lists beside the reasons', () => {
    show(explanation)
    expect(screen.getAllByRole('listitem')).toHaveLength(reasons.length)
    expect(screen.queryByText(/rating goals own/i)).not.toBeInTheDocument()
  })

  it('keeps the order of the API, so "everything else" stays last', () => {
    show(explanation)
    const labels = screen.getAllByRole('listitem').map((item) => item.firstChild?.textContent)
    expect(labels).toEqual([
      'Bookmakers’ odds in past matches',
      'Goals scored and conceded',
      'Playing at home',
      'Everything else',
    ])
  })

  it('gives the strongest reason a full half and the weakest a visible bar', () => {
    show(explanation)
    expect(barOf('Bookmakers’ odds in past matches').style.width).toBe('50%')
    expect(Number.parseFloat(barOf('Everything else').style.width)).toBeGreaterThan(0)
  })

  /** A bar rounded at both ends pulls away from the line it is measured from. */
  it('rounds only the end away from the centre line', () => {
    show(explanation)
    expect(barOf('Playing at home').className).toContain('rounded-l-full')
    expect(barOf('Playing at home').className).not.toContain('rounded-r-full')
    expect(barOf('Goals scored and conceded').className).toContain('rounded-r-full')
    expect(barOf('Goals scored and conceded').className).not.toContain('rounded-l-full')
  })

  it('still shows a reason it has no words for yet', () => {
    show({ ...explanation, reasons: [{ signal: 'red_cards', favours: 'home', multiplier: 1.1 }] })
    expect(screen.getByText('Red cards')).toBeInTheDocument()
  })
})
