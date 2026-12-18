import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { Route, Routes, useLocation } from 'react-router'
import RequireSession from './RequireSession'
import { renderWithQuery } from '../../test/renderWithQuery'
import * as accounts from '../../services/accounts'
import * as admin from '../../services/admin'
import type { Account } from '../../types/account'

const FREE: Account = {
  email: 'reader@example.com',
  tier: 'free',
  tier_expires_at: null,
  trial_used: false,
  email_verified: false,
  last_login_at: null,
  csrf_token: 'issued-token',
}

function LoginProbe() {
  const location = useLocation()
  return <p>Login at {location.search}</p>
}

const app = (
  <Routes>
    <Route
      path={'/bets'}
      element={
        <RequireSession>
          <p>Picks</p>
        </RequireSession>
      }
    />
    <Route path={'/login'} element={<LoginProbe />} />
  </Routes>
)

afterEach(() => vi.restoreAllMocks())

describe('RequireSession', () => {
  it('sends a visitor to sign in, remembering where they were going', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)
    renderWithQuery(app, { route: '/bets?day=today' })

    expect(await screen.findByText(/Login at/)).toHaveTextContent(
      `Login at ?next=${encodeURIComponent('/bets?day=today')}`,
    )
    expect(screen.queryByText('Picks')).not.toBeInTheDocument()
  })

  it('lets a customer through', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(FREE)
    vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)
    renderWithQuery(app, { route: '/bets' })

    expect(await screen.findByText('Picks')).toBeInTheDocument()
  })

  it('lets the administrator through without a customer session', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(admin, 'getAdmin').mockResolvedValue({
      username: 'gabox',
      last_login_at: null,
      csrf_token: 'admin-token',
    })
    renderWithQuery(app, { route: '/bets' })

    expect(await screen.findByText('Picks')).toBeInTheDocument()
  })

  it('decides nothing while the sessions are still being asked about', () => {
    vi.spyOn(accounts, 'getMe').mockReturnValue(new Promise(() => null))
    vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)
    renderWithQuery(app, { route: '/bets' })

    expect(screen.queryByText('Picks')).not.toBeInTheDocument()
    expect(screen.queryByText(/Login at/)).not.toBeInTheDocument()
  })
})
