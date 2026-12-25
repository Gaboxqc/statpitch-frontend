import { describe, expect, it } from 'vitest'
import { rewrites } from '../vercel.json'

/**
 * Vercel answers with a real file first and tries this rule only when there is
 * none. The site's domain strips `/statpitch` before forwarding, so the rule
 * sees `/pricing`, never `/statpitch/pricing`.
 */
const [rule] = rewrites
const reachesTheApp = (path: string) => new RegExp(`^${rule.source}$`).test(path)

describe('vercel.json', () => {
  it('has one rule, and it serves the app', () => {
    expect(rewrites).toHaveLength(1)
    expect(rule.destination).toBe('/index.html')
  })

  it.each([
    '/pricing',
    '/login',
    '/predictions',
    '/fixture/123',
    '/track-record',
    '/bets',
    '/account',
    '/admin',
    '/admin/accounts/7',
    '/admin/trial-requests',
    '/no-such-page',
  ])('sends %s to the app', (path) => {
    expect(reachesTheApp(path)).toBe(true)
  })

  /** A tab left open across a deploy asks for old chunks; HTML is not a script. */
  it('leaves a missing build file as a 404', () => {
    expect(reachesTheApp('/assets/PricingPage-old.js')).toBe(false)
  })
})
