import type { Role, SessionUser } from './types'

// The login form (app/page.tsx) saves the user under this key.
const KEY = 'rideShieldUser'

export function getUser(): SessionUser | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as SessionUser) : null
  } catch {
    return null
  }
}

export function clearUser() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

// Same routes the login form already redirects to.
export function homeFor(role: Role): string {
  if (role === 'owner') return '/owner/dashboard'
  if (role === 'admin') return '/admin/dashboard'
  return '/dashboard'
}
