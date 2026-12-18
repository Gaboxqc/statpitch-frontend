import { useMutation } from '@tanstack/react-query'
import { useAccount, useLogout } from './useAccount'
import { useAdminLogout, useAdminSession } from './useAdminSession'

/**
 * Whether *anybody* is signed in, across both identities.
 *
 * The customer and admin sessions stay separate for entitlement — an admin
 * session opens no paid route, and a subscription opens no admin one — but the
 * chrome has one question to answer, "is this browser signed in?", and an admin
 * who was told "Sign in" while holding a live session could do nothing with it.
 */
export interface SessionState {
  /** A customer session, an admin session, or both. */
  isSignedIn: boolean
  isCustomer: boolean
  isAdmin: boolean
  /** True until both `/accounts/me` and `/auth/me` have settled. */
  loading: boolean
}

export function useSession(): SessionState {
  const customer = useAccount()
  const admin = useAdminSession()

  return {
    isSignedIn: customer.isSignedIn || admin.isAdmin,
    isCustomer: customer.isSignedIn,
    isAdmin: admin.isAdmin,
    loading: customer.loading || admin.loading,
  }
}

/**
 * Signs out of whichever sessions are open. One button in the navbar, so it
 * ends everything that button's owner is signed in as rather than leaving the
 * other identity quietly behind.
 */
export function useSignOutEverywhere() {
  const { isCustomer, isAdmin } = useSession()
  const customerLogout = useLogout()
  const adminLogout = useAdminLogout()

  return useMutation({
    mutationFn: async () => {
      await Promise.all([
        isCustomer ? customerLogout.mutateAsync() : null,
        isAdmin ? adminLogout.mutateAsync() : null,
      ])
    },
  })
}
