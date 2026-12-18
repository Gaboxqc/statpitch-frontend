import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import Upsell from './Upsell'
import { renderWithQuery } from '../../test/renderWithQuery'
import * as accounts from '../../services/accounts'
import * as admin from '../../services/admin'
import type { AdminUser } from '../../types/admin'

const ADMIN: AdminUser = {
  username: 'gabox',
  last_login_at: null,
  csrf_token: 'admin-token',
}

afterEach(() => vi.restoreAllMocks())

describe('Upsell', () => {
  it('asks a visitor to sign up', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)
    renderWithQuery(<Upsell variant={'inline'} />)

    expect(await screen.findByRole('link', { name: /sign up free/i })).toBeInTheDocument()
  })

  /** An admin is signed in: telling them to sign up was the bug. */
  it('never asks a signed-in admin to sign up', async () => {
    vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
    vi.spyOn(admin, 'getAdmin').mockResolvedValue(ADMIN)
    renderWithQuery(<Upsell variant={'inline'} />)

    expect(await screen.findByRole('link', { name: /see plans/i })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /sign up free/i })).not.toBeInTheDocument()
  })
})
