'use client'

import { useState } from 'react'
import { api } from '@/lib/api'
import type { Booking, Role } from '@/lib/types'
import { Empty, StatusBadge, fmtDate, money, vehicleImage } from './ui'

type Action = { label: string; status: string; tone?: 'danger' | 'primary' }

function actionsFor(role: Role, status: string): Action[] {
  if (role === 'student') {
    return status === 'Pending' || status === 'Confirmed'
      ? [{ label: 'Cancel', status: 'Cancelled', tone: 'danger' }]
      : []
  }
  if (status === 'Pending') {
    return [
      { label: 'Confirm', status: 'Confirmed', tone: 'primary' },
      { label: 'Reject', status: 'Rejected', tone: 'danger' },
    ]
  }
  if (status === 'Confirmed') {
    return [
      { label: 'Mark completed', status: 'Completed', tone: 'primary' },
      { label: 'Cancel', status: 'Cancelled', tone: 'danger' },
    ]
  }
  return []
}

// One bookings table used by renters, owners and admins.
export function BookingList({
  bookings,
  role,
  onUpdated,
  onMessage,
  emptyTitle,
  emptyHint,
}: {
  bookings: Booking[]
  role: Role
  onUpdated: (booking: Booking) => void
  onMessage: (text: string, kind?: 'ok' | 'error') => void
  emptyTitle: string
  emptyHint?: string
}) {
  const [busyId, setBusyId] = useState<string | null>(null)

  async function change(b: Booking, a: Action) {
    if (a.tone === 'danger' && !window.confirm(`${a.label} this booking?`)) return
    setBusyId(b._id)
    try {
      const res = await api.updateBookingStatus(b._id, a.status)
      onUpdated(res.booking)
      onMessage(res.message)
    } catch (err) {
      onMessage(err instanceof Error ? err.message : 'Could not update the booking.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (bookings.length === 0) return <Empty title={emptyTitle} hint={emptyHint} />

  const showRenter = role !== 'student'

  return (
    <div className="dash-table-wrap">
      <table className="dash-table">
        <thead>
          <tr>
            <th>Vehicle</th>
            <th>Dates</th>
            <th>Total</th>
            <th>{showRenter ? 'Renter' : 'Owner'}</th>
            <th>Status</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => {
            const person = showRenter ? b.renter : b.owner
            return (
              <tr key={b._id}>
                <td>
                  <div className="dash-cell-vehicle">
                    <img src={vehicleImage(b.vehicle ?? {})} alt="" />
                    <span>
                      <strong>{b.vehicle?.name ?? 'Removed vehicle'}</strong>
                      <small>{b.vehicle?.type}</small>
                    </span>
                  </div>
                </td>
                <td>
                  {fmtDate(b.startDate)} → {fmtDate(b.endDate)}
                  <small className="dash-sub">{b.days} {b.days === 1 ? 'day' : 'days'}</small>
                </td>
                <td><strong>{money(b.totalPrice)}</strong></td>
                <td>
                  {person?.name ?? '—'}
                  {showRenter && person && 'email' in person && <small className="dash-sub">{person.email}</small>}
                </td>
                <td><StatusBadge status={b.status} /></td>
                <td>
                  <div className="dash-actions">
                    {actionsFor(role, b.status).map((a) => (
                      <button
                        key={a.status}
                        className={`dash-mini ${a.tone ? `is-${a.tone}` : ''}`}
                        disabled={busyId === b._id}
                        onClick={() => change(b, a)}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
