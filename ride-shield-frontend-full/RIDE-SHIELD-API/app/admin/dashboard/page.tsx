'use client'

import { useCallback, useEffect, useState } from 'react'
import { CarFront, ClipboardList, Pencil, Plus, Trash2, UsersRound, Wallet } from 'lucide-react'
import { api } from '@/lib/api'
import type { AppUser, Booking, SessionUser, Vehicle } from '@/lib/types'
import { DashboardShell } from '@/components/dashboard/shell'
import { BookingList } from '@/components/dashboard/booking-list'
import { VehicleFormModal } from '@/components/dashboard/vehicle-form'
import { Empty, StatCard, Tabs, fmtDate, money, ownerName, useNotice, vehicleImage } from '@/components/dashboard/ui'

const ROLE_LABEL = { student: 'Renter', owner: 'Owner', admin: 'Admin' } as const

export default function AdminDashboard() {
  return (
    <DashboardShell
      role="admin"
      kicker="Admin dashboard"
      title={<>Everything on <em>Ride Shield.</em></>}
      subtitle="Manage users, vehicles and bookings across the whole platform."
    >
      {(user) => <AdminContent user={user} />}
    </DashboardShell>
  )
}

function AdminContent({ user }: { user: SessionUser }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [users, setUsers] = useState<AppUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'vehicles' | 'bookings' | 'users'>('vehicles')
  const [form, setForm] = useState<{ vehicle?: Vehicle } | null>(null)
  const notice = useNotice()

  const load = useCallback(async () => {
    try {
      setError('')
      const [v, b, u] = await Promise.all([
        api.getVehicles() as Promise<Vehicle[]>,
        api.getBookings(),
        api.getUsers(),
      ])
      setVehicles(Array.isArray(v) ? v : [])
      setBookings(Array.isArray(b) ? b : [])
      setUsers(Array.isArray(u) ? u : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function removeVehicle(v: Vehicle) {
    if (!window.confirm(`Delete "${v.name}"? This cannot be undone.`)) return
    try {
      const res = await api.deleteVehicle(v._id)
      setVehicles((list) => list.filter((x) => x._id !== v._id))
      notice.show(res.message)
    } catch (err) {
      notice.show(err instanceof Error ? err.message : 'Could not delete the vehicle.', 'error')
    }
  }

  async function removeUser(u: AppUser) {
    if (!window.confirm(`Delete ${u.name} (${u.email})? This cannot be undone.`)) return
    try {
      const res = await api.deleteUser(u._id)
      setUsers((list) => list.filter((x) => x._id !== u._id))
      notice.show(res.message)
    } catch (err) {
      notice.show(err instanceof Error ? err.message : 'Could not delete the user.', 'error')
    }
  }

  if (loading) return <div className="dash-loading">Loading the platform…</div>

  if (error) {
    return (
      <div className="dash-error">
        <p>{error}</p>
        <button className="button button-dark button-small" onClick={() => { setLoading(true); load() }}>Try again</button>
      </div>
    )
  }

  const revenue = bookings
    .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
    .reduce((sum, b) => sum + b.totalPrice, 0)

  return (
    <>
      {notice.node}

      <div className="dash-stats dash-stats-4">
        <StatCard icon={UsersRound} label="Users" value={users.length} />
        <StatCard icon={CarFront} label="Vehicles" value={vehicles.length} />
        <StatCard icon={ClipboardList} label="Bookings" value={bookings.length} />
        <StatCard icon={Wallet} label="Booked value" value={money(revenue)} />
      </div>

      <div className="dash-tabs-row">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'vehicles', label: 'Vehicles', count: vehicles.length },
            { id: 'bookings', label: 'Bookings', count: bookings.length },
            { id: 'users', label: 'Users', count: users.length },
          ]}
        />
        {tab === 'vehicles' && (
          <button className="button button-teal button-small" onClick={() => setForm({})}>
            <Plus size={16} /> Add vehicle
          </button>
        )}
      </div>

      {tab === 'vehicles' && (
        vehicles.length === 0 ? (
          <Empty title="No vehicles listed yet." hint="Use “Add vehicle”, or wait for owners to list theirs." />
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr><th>Vehicle</th><th>Owner</th><th>Price / day</th><th>Status</th><th aria-label="Actions" /></tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v._id}>
                    <td>
                      <div className="dash-cell-vehicle">
                        <img src={vehicleImage(v)} alt="" />
                        <span><strong>{v.name}</strong><small>{v.type}</small></span>
                      </div>
                    </td>
                    <td>{ownerName(v)}</td>
                    <td><strong>{money(v.price)}</strong></td>
                    <td><span className={`dash-badge ${v.status === 'Available' ? 'badge-confirmed' : 'badge-pending'}`}>{v.status}</span></td>
                    <td>
                      <div className="dash-actions">
                        <button className="dash-mini" onClick={() => setForm({ vehicle: v })}><Pencil size={12} /> Edit</button>
                        <button className="dash-mini is-danger" onClick={() => removeVehicle(v)}><Trash2 size={12} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {tab === 'bookings' && (
        <BookingList
          role="admin"
          bookings={bookings}
          onUpdated={(u) => setBookings((list) => list.map((b) => (b._id === u._id ? u : b)))}
          onMessage={notice.show}
          emptyTitle="No bookings yet."
          emptyHint="Bookings from all renters will appear here."
        />
      )}

      {tab === 'users' && (
        users.length === 0 ? (
          <Empty title="No users found." />
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th aria-label="Actions" /></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td><span className="dash-badge badge-role">{ROLE_LABEL[u.role] ?? u.role}</span></td>
                    <td>{u.createdAt ? fmtDate(u.createdAt) : '—'}</td>
                    <td>
                      <div className="dash-actions">
                        {u._id !== user.id && u.role !== 'admin' && (
                          <button className="dash-mini is-danger" onClick={() => removeUser(u)}><Trash2 size={12} /> Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {form && (
        <VehicleFormModal
          vehicle={form.vehicle}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null)
            notice.show(form.vehicle ? 'Vehicle updated successfully' : 'Vehicle added successfully')
            load() // refresh so owner names come back populated
          }}
        />
      )}
    </>
  )
}
