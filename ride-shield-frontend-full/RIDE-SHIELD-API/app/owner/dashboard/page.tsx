'use client'

import { useCallback, useEffect, useState } from 'react'
import { BellRing, CarFront, CircleCheck, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { api } from '@/lib/api'
import type { Booking, SessionUser, Vehicle } from '@/lib/types'
import { DashboardShell } from '@/components/dashboard/shell'
import { BookingList } from '@/components/dashboard/booking-list'
import { VehicleCard } from '@/components/dashboard/vehicle-card'
import { VehicleFormModal } from '@/components/dashboard/vehicle-form'
import { Empty, StatCard, Tabs, money, useNotice } from '@/components/dashboard/ui'

export default function OwnerDashboard() {
  return (
    <DashboardShell
      role="owner"
      kicker="Owner dashboard"
      title={<>Your fleet. <em>Your earnings.</em></>}
      subtitle="List vehicles, approve booking requests, and see what your rides are earning."
    >
      {(user) => <OwnerContent user={user} />}
    </DashboardShell>
  )
}

function OwnerContent({ user }: { user: SessionUser }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'vehicles' | 'bookings'>('vehicles')
  const [form, setForm] = useState<{ vehicle?: Vehicle } | null>(null)
  const notice = useNotice()

  const load = useCallback(async () => {
    try {
      setError('')
      const [v, b] = await Promise.all([
        api.getVehicles() as Promise<Vehicle[]>,
        api.getBookings(),
      ])
      // Only this owner's vehicles
      setVehicles((Array.isArray(v) ? v : []).filter((x) => typeof x.owner === 'object' && x.owner?._id === user.id))
      setBookings(Array.isArray(b) ? b : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your dashboard.')
    } finally {
      setLoading(false)
    }
  }, [user.id])

  useEffect(() => { load() }, [load])

  async function remove(v: Vehicle) {
    if (!window.confirm(`Delete "${v.name}"? This cannot be undone.`)) return
    try {
      const res = await api.deleteVehicle(v._id)
      setVehicles((list) => list.filter((x) => x._id !== v._id))
      notice.show(res.message)
    } catch (err) {
      notice.show(err instanceof Error ? err.message : 'Could not delete the vehicle.', 'error')
    }
  }

  if (loading) return <div className="dash-loading">Loading your fleet…</div>

  if (error) {
    return (
      <div className="dash-error">
        <p>{error}</p>
        <button className="button button-dark button-small" onClick={() => { setLoading(true); load() }}>Try again</button>
      </div>
    )
  }

  const pending = bookings.filter((b) => b.status === 'Pending').length
  const confirmed = bookings.filter((b) => b.status === 'Confirmed').length
  const earned = bookings
    .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
    .reduce((sum, b) => sum + b.totalPrice, 0)

  return (
    <>
      {notice.node}

      <div className="dash-stats dash-stats-4">
        <StatCard icon={CarFront} label="My vehicles" value={vehicles.length} />
        <StatCard icon={BellRing} label="Pending requests" value={pending} />
        <StatCard icon={CircleCheck} label="Confirmed bookings" value={confirmed} />
        <StatCard icon={Wallet} label="Earnings" value={money(earned)} />
      </div>

      <div className="dash-tabs-row">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'vehicles', label: 'My vehicles', count: vehicles.length },
            { id: 'bookings', label: 'Booking requests', count: bookings.length },
          ]}
        />
        {tab === 'vehicles' && (
          <button className="button button-teal button-small" onClick={() => setForm({})}>
            <Plus size={16} /> Add vehicle
          </button>
        )}
      </div>

      {tab === 'vehicles' ? (
        vehicles.length === 0 ? (
          <Empty title="You have not listed any vehicles yet." hint="Use “Add vehicle” to put your first ride in front of renters." />
        ) : (
          <div className="vehicle-grid">
            {vehicles.map((v) => (
              <VehicleCard key={v._id} vehicle={v}>
                <div className="dash-card-actions">
                  <button className="button button-outline book-button" onClick={() => setForm({ vehicle: v })}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="button button-outline book-button is-danger" onClick={() => remove(v)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </VehicleCard>
            ))}
          </div>
        )
      ) : (
        <BookingList
          role="owner"
          bookings={bookings}
          onUpdated={(u) => setBookings((list) => list.map((b) => (b._id === u._id ? u : b)))}
          onMessage={notice.show}
          emptyTitle="No booking requests yet."
          emptyHint="When a renter books one of your vehicles it will show up here."
        />
      )}

      {form && (
        <VehicleFormModal
          vehicle={form.vehicle}
          onClose={() => setForm(null)}
          onSaved={(saved, message) => {
            // Keep the owner info the list needs
            const withOwner: Vehicle = { ...saved, owner: { _id: user.id, name: user.name } }
            setVehicles((list) =>
              form.vehicle ? list.map((x) => (x._id === saved._id ? withOwner : x)) : [withOwner, ...list]
            )
            setForm(null)
            notice.show(message)
          }}
        />
      )}
    </>
  )
}
