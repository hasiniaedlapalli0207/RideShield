'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { LogOut, ShieldCheck } from 'lucide-react'
import { clearUser, getUser, homeFor } from '@/lib/session'
import type { Role, SessionUser } from '@/lib/types'

const ROLE_LABEL: Record<Role, string> = {
  student: 'Renter',
  owner: 'Vehicle owner',
  admin: 'Admin',
}

// Wraps every page shown after login: checks the saved login, sends people
// to the right dashboard for their role, and gives all pages the same header.
export function DashboardShell({
  role,
  kicker,
  title,
  subtitle,
  children,
}: {
  role: Role
  kicker: string
  title: ReactNode
  subtitle: string
  children: (user: SessionUser) => ReactNode
}) {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)

  useEffect(() => {
    const saved = getUser()
    if (!saved) {
      router.replace('/')
    } else if (saved.role !== role) {
      router.replace(homeFor(saved.role))
    } else {
      setUser(saved)
    }
  }, [role, router])

  function logout() {
    clearUser()
    router.replace('/')
  }

  if (!user) {
    return (
      <main className="site-shell dash-shell">
        <div className="dash-loading">Loading your dashboard…</div>
      </main>
    )
  }

  return (
    <main className="site-shell dash-shell">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Ride Shield home">
          <span className="brand-mark"><ShieldCheck size={21} strokeWidth={2.2} /></span>
          <span>ride<span>shield</span></span>
        </Link>
        <div className="header-actions">
          <span className="dash-user">
            <strong>{user.name}</strong>
            <small>{ROLE_LABEL[user.role]}</small>
          </span>
          <button className="button button-dark button-small" onClick={logout}>
            <LogOut size={15} /> Log out
          </button>
        </div>
      </header>

      <section className="dash-intro">
        <span className="kicker">{kicker}</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </section>

      <div className="dash-body">{children(user)}</div>

      <footer className="dash-footer">
        <span>© 2026 Ride Shield. All rights reserved.</span>
        <span>Move through life with confidence.</span>
      </footer>
    </main>
  )
}
