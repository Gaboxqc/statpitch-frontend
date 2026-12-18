import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HomePage from './HomePage'
import { renderWithQuery } from '../test/renderWithQuery'
import * as accounts from '../services/accounts'
import * as predictions from '../services/predictions'
import { competitionsFixture } from '../test/fixtures'
import type { Account } from '../types/account'

const PRO: Account = {
  email: 'reader@example.com',
  tier: 'pro',
  tier_expires_at: null,
  trial_used: true,
  email_verified: false,
  last_login_at: null,
  csrf_token: 'issued-token',
}

afterEach(() => vi.restoreAllMocks())

describe('HomePage', () => {
  it('explains the product and sends a visitor to the predictions', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
    renderWithQuery(<HomePage />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/every fixture forecast/i)
    expect(screen.getByRole('link', { name: /see today’s predictions/i })).toHaveAttribute(
      'href',
      '/predictions',
    )
    expect(await screen.findByRole('link', { name: /create a free account/i })).toBeInTheDocument()
  })

  /** Coverage is counted from the API, never written into the copy. */
  it('counts the competitions from the API', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
    renderWithQuery(<HomePage />)

    expect(
      await screen.findByText(
        (_, el) =>
          el?.tagName === 'P' &&
          /Of the 4 competitions covered/.test(el.textContent ?? '') === true,
      ),
    ).toBeInTheDocument()
  })

  it('steps through how a prediction is made', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
    renderWithQuery(<HomePage />)

    const tab = screen.getByRole('tab', { name: /check the price/i })
    expect(tab).toHaveAttribute('aria-selected', 'false')
    await userEvent.click(tab)
    expect(tab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /rate the clubs/i })).toHaveAttribute(
      'aria-selected',
      'false',
    )
  })

  it('points somebody already signed in at the app rather than at sign-up', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(PRO)
    vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
    renderWithQuery(<HomePage />)

    expect(await screen.findByRole('link', { name: /open predictions/i })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /create a free account/i })).not.toBeInTheDocument()
  })
})
