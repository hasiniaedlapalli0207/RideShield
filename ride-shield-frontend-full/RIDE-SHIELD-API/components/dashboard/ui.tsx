'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { BookingStatus, Vehicle } from '@/lib/types'

export const VEHICLE_TYPES = ['Car', 'SUV', 'Bike', 'Scooter', 'Luxury'] as const

export const money = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

// Uses the owner's image when there is one, otherwise a Ride Shield photo.
export function vehicleImage(v: { type?: string; image?: string }) {
  if (v.image) return v.image
  if (v.type === 'Bike') return '/images/ride-shield-bike.png'
  if (v.type === 'Scooter') return '/images/ride-shield-scooter.png'
  return '/images/ride-shield-sedan.png'
}

export function ownerName(v: Vehicle) {
  return v.owner && typeof v.owner === 'object' ? v.owner.name : '—'
}

export function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value: ReactNode
}) {
  return (
    <div className="dash-stat">
      <span className="category-icon"><Icon size={22} /></span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  )
}

export function StatusBadge({ status }: { status: BookingStatus | string }) {
  return <span className={`dash-badge badge-${status.toLowerCase()}`}>{status}</span>
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number }[]
  active: T
  onChange: (id: T) => void
}) {
  return (
    <div className="dash-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          className={`dash-tab ${active === t.id ? 'is-active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.count !== undefined && <span>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="dash-empty">
      <p>{title}</p>
      {hint && <small>{hint}</small>}
    </div>
  )
}

// Small message at the top of the page: "Vehicle added", errors, etc.
export function useNotice() {
  const [notice, setNotice] = useState<{ text: string; kind: 'ok' | 'error' } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((text: string, kind: 'ok' | 'error' = 'ok') => {
    setNotice({ text, kind })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setNotice(null), 4500)
  }, [])

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  const node = notice ? (
    <div
      role={notice.kind === 'error' ? 'alert' : 'status'}
      className={`dash-notice ${notice.kind === 'error' ? 'is-error' : ''}`}
    >
      {notice.text}
    </div>
  ) : null

  return { node, show }
}
