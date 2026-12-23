'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, CarFront, ClipboardList, Search, Wallet, X } from 'lucide-react'
import { api } from '@/lib/api'
import type { Booking, Vehicle } from '@/lib/types'
import { DashboardShell } from '@/components/dashboard/shell'
import { BookingList } from '@/components/dashboard/booking-list'
import { VehicleCard } from '@/components/dashboard/vehicle-card'
import { Empty, StatCard, Tabs, VEHICLE_TYPES, fmtDate, money, useNotice, vehicleImage } from '@/components/dashboard/ui'

const todayISO = () => new Date().toLocaleDateString('en-CA') // yyyy-mm-dd, local time

export default function RenterDashboard() {
  return (
    <DashboardShell
      role="student"
      kicker="Renter dashboard"
      title={<>Find your perfect <em>ride.</em></>}
      subtitle="Browse verified vehicles, book your dates, and keep track of every trip."
    >
      {() => <RenterContent />}
    </DashboardShell>
  )
}

function RenterContent() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'browse' | 'bookings'>('browse')
  const [query, setQuery] = useState('')
  const [type, setType] = useState('All')
  const [booking, setBooking] = useState<Vehicle | null>(null)
  const notice = useNotice()

  const load = useCallback(async () => {
    try {
      setError('')
      const [v, b] = await Promise.all([api.getVehicles() as Promise<Vehicle[]>, api.getBookings()])
      setVehicles(Array.isArray(v) ? v : [])
      setBookings(Array.isArray(b) ? b : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          (type === 'All' || v.type === type) &&
          v.name.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [vehicles, type, query]
  )

  const upcoming = bookings.filter((b) => b.status === 'Pending' || b.status === 'Confirmed').length
  const spent = bookings
    .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
    .reduce((sum, b) => sum + b.totalPrice, 0)

  function replaceBooking(updated: Booking) {
    setBookings((list) => list.map((b) => (b._id === updated._id ? updated : b)))
  }

  if (loading) return <div className="dash-loading">Loading verified vehicles…</div>

  if (error) {
    return (
      <div className="dash-error">
        <p>{error}</p>
        <button className="button button-dark button-small" onClick={() => { setLoading(true); load() }}>Try again</button>
      </div>
    )
  }

  return (
    <>
      {notice.node}

      <div className="dash-stats">
        <StatCard icon={CarFront} label="Vehicles available" value={vehicles.filter((v) => v.status === 'Available').length} />
        <StatCard icon={ClipboardList} label="Active bookings" value={upcoming} />
        <StatCard icon={Wallet} label="Booked so far" value={money(spent)} />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'browse', label: 'Browse vehicles', count: vehicles.length },
          { id: 'bookings', label: 'My bookings', count: bookings.length },
        ]}
      />

      {tab === 'browse' ? (
        <>
          <div className="dash-toolbar">
            <label className="dash-search">
              <Search size={16} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search vehicles" />
            </label>
            <div className="dash-chips">
              {['All', ...VEHICLE_TYPES].map((t) => (
                <button key={t} className={`dash-chip ${type === t ? 'is-active' : ''}`} onClick={() => setType(t)}>{t}</button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <Empty
              title={vehicles.length === 0 ? 'No vehicles have been listed yet.' : 'No vehicles match your search.'}
              hint={vehicles.length === 0 ? 'Check back soon — owners are adding rides.' : 'Try a different type or name.'}
            />
          ) : (
            <div className="vehicle-grid">
              {filtered.map((v) => (
                <VehicleCard key={v._id} vehicle={v} showOwner>
                  <button
                    className="button button-outline book-button"
                    disabled={v.status !== 'Available'}
                    onClick={() => setBooking(v)}
                  >
                    {v.status === 'Available' ? <>Book Now <ArrowRight size={15} /></> : 'Not available'}
                  </button>
                </VehicleCard>
              ))}
            </div>
          )}
        </>
      ) : (
        <BookingList
          role="student"
          bookings={bookings}
          onUpdated={replaceBooking}
          onMessage={notice.show}
          emptyTitle="You have not booked anything yet."
          emptyHint="Pick a vehicle from Browse vehicles to get started."
        />
      )}

      {booking && (
        <BookingModal
          vehicle={booking}
          onClose={() => setBooking(null)}
          onBooked={(b, message) => {
            setBookings((list) => [b, ...list])
            setBooking(null)
            setTab('bookings')
            notice.show(message)
          }}
        />
      )}
    </>
  )
}

function BookingModal({
  vehicle,
  onClose,
  onBooked,
}: {
  vehicle: Vehicle
  onClose: () => void
  onBooked: (booking: Booking, message: string) => void
}) {
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const days =
    start && end && end >= start
      ? Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
      : 0

  async function submit() {
    setError('')
    if (!start || !end) return setError('Please select both dates.')
    if (end < start) return setError('Return date must be on or after the pick-up date.')

    setSaving(true)
    try {
      const res = await api.createBooking({ vehicleId: vehicle._id, startDate: start, endDate: end })
      onBooked(res.booking, 'Booking request sent. The owner will confirm it shortly.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="auth-modal dash-modal" role="dialog" aria-modal="true" aria-labelledby="book-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <span className="kicker">Book your ride</span>
        <h2 id="book-title">{vehicle.name}</h2>

        <div className="dash-book-vehicle">
          <img src={vehicleImage(vehicle)} alt="" />
          <span>
            <strong>{money(vehicle.price)}<small> / day</small></strong>
            <small>{vehicle.type}{vehicle.specs ? ` · ${vehicle.specs}` : ''}</small>
          </span>
        </div>

        <div className="dash-form-row">
          <label className="auth-label">
            <span className="dash-label-icon"><CalendarDays size={13} /> Pick-up date</span>
            <input
              type="date"
              min={todayISO()}
              value={start}
              onChange={(e) => {
                setStart(e.target.value)
                if (end && e.target.value > end) setEnd(e.target.value)
              }}
            />
          </label>
          <label className="auth-label">
            <span className="dash-label-icon"><CalendarDays size={13} /> Return date</span>
            <input type="date" min={start || todayISO()} value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>

        <div className="dash-total">
          <span>{days > 0 ? `${days} ${days === 1 ? 'day' : 'days'} × ${money(vehicle.price)}` : 'Choose your dates'}</span>
          <strong>{days > 0 ? money(days * vehicle.price) : '—'}</strong>
        </div>
        {days > 0 && <p className="dash-hint">Pick-up and return days are both counted. Dates: {fmtDate(start)} → {fmtDate(end)}.</p>}

        {error && <p role="alert" className="auth-error">{error}</p>}

        <button className="button button-teal full-button" disabled={saving} onClick={submit}>
          {saving ? 'Please wait...' : 'Confirm booking'}
          {!saving && <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  )
}
