import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { performanceFixture } from './test/fixtures'

/**
 * Opens the app the way a pasted link does: the address is set before it loads.
 * The router is built on import, so each test needs fresh modules, and the
 * sessions are stubbed on those same fresh copies. Vitest resets the base to
 * `/`, so the deploy path is put back by hand.
 */
async function openDirectly(path: string, stub?: () => Promise<void>) {
  vi.resetModules()
  vi.stubEnv('BASE_URL', '/statpitch/')
  window.history.replaceState(null, '', `/statpitch${path}`)

  const accounts = await import('./services/accounts')
  const admin = await import('./services/admin')
  vi.spyOn(accounts, 'getMe').mockResolvedValue(null)
  vi.spyOn(admin, 'getAdmin').mockResolvedValue(null)

  await stub?.()

  const { default: App } = await import('./App')
  render(<App />)
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  window.history.replaceState(null, '', '/')
})

describe('App', () => {
  it.each(['/no-such-page', '/admin/no-such-page'])(
    'answers the unknown address %s with a way home',
    async (path) => {
      await openDirectly(path)

      expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute(
        'href',
        '/statpitch',
      )
    },
  )

  it('opens the track record for a visitor instead of the sign-in page', async () => {
    await openDirectly('/track-record', async () => {
      const predictions = await import('./services/predictions')
      vi.spyOn(predictions, 'getPerformance').mockResolvedValue(performanceFixture)
      vi.spyOn(predictions, 'getCompetitions').mockResolvedValue([])
    })

    expect(await screen.findByText(/too early to judge: 37 of 450/i)).toBeInTheDocument()
    expect(window.location.pathname).toBe('/statpitch/track-record')
  })

  it('opens a known page from its own address', async () => {
    await openDirectly('/login')

    expect(await screen.findByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Page not found' })).not.toBeInTheDocument()
  })
})
