import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import userEvent from '@testing-library/user-event'
import HomePage from './HomePage'
import { renderWithQuery } from '../test/renderWithQuery'
import * as accounts from '../services/accounts'
import * as predictions from '../services/predictions'
import * as admin from '../services/admin'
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

/** Anonymous on both identities, with the competitions answered. */
function visitor() {
  vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
  vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)
  vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
}

/** The home route plus somewhere for a redirect to land. */
const app = (
  <Routes>
    <Route path={'/'} element={<HomePage />} />
    <Route path={'/predictions'} element={<p>Predictions page</p>} />
  </Routes>
)

describe('HomePage', () => {
  it('explains the product and invites a visitor to sign up', async () => {
    visitor()
    renderWithQuery(app)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/every fixture forecast/i)
    const signUp = screen.getAllByRole('link', { name: /create a free account/i })
    expect(signUp[0]).toHaveAttribute('href', '/login?new=1')
    expect(screen.getByRole('link', { name: /how it works/i })).toHaveAttribute(
      'href',
      '#how-it-works',
    )
  })

  /** Every covered competition shows up by name, with its badge. */
  it('lists every competition from the API', async () => {
    visitor()
    renderWithQuery(app)

    const list = await screen.findByRole('heading', { name: /forecasting \d+ competitions/i })
    const items = list.parentElement!.querySelectorAll('li')
    expect(items).toHaveLength(competitionsFixture.length)
    expect(items[0]).toHaveTextContent(competitionsFixture[0].short_name)
  })

  /** Coverage is counted from the API, never written into the copy. */
  it('counts the competitions from the API', async () => {
    visitor()
    renderWithQuery(app)

    expect(
      await screen.findByText(
        (_, el) =>
          el?.tagName === 'P' &&
          /Of the 4 competitions covered/.test(el.textContent ?? '') === true,
      ),
    ).toBeInTheDocument()
  })

  it('steps through how a prediction is made', async () => {
    visitor()
    renderWithQuery(app)

    const tab = screen.getByRole('tab', { name: /check the price/i })
    expect(tab).toHaveAttribute('aria-selected', 'false')
    await userEvent.click(tab)
    expect(tab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /rate the clubs/i })).toHaveAttribute(
      'aria-selected',
      'false',
    )
  })

  it('sends a signed-in customer straight to the predictions', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(PRO)
    vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)
    vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
    renderWithQuery(app)

    expect(await screen.findByText('Predictions page')).toBeInTheDocument()
  })

  it('sends the administrator straight to the predictions too', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(admin, 'getAdmin').mockResolvedValue({
      username: 'gabox',
      last_login_at: null,
      csrf_token: 'admin-token',
    })
    vi.spyOn(predictions, 'getCompetitions').mockResolvedValue(competitionsFixture)
    renderWithQuery(app)

    expect(await screen.findByText('Predictions page')).toBeInTheDocument()
  })
})
