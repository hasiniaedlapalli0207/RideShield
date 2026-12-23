'use client'

import { useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { api } from '@/lib/api'
import type { Vehicle } from '@/lib/types'
import { VEHICLE_TYPES } from './ui'

// Add / edit vehicle popup. Uses the same modal look as login.
export function VehicleFormModal({
  vehicle,
  onClose,
  onSaved,
}: {
  vehicle?: Vehicle
  onClose: () => void
  onSaved: (vehicle: Vehicle, message: string) => void
}) {
  const editing = Boolean(vehicle)
  const [name, setName] = useState(vehicle?.name ?? '')
  const [type, setType] = useState<string>(vehicle?.type ?? 'Car')
  const [price, setPrice] = useState(vehicle ? String(vehicle.price) : '')
  const [status, setStatus] = useState<string>(vehicle?.status ?? 'Available')
  const [specs, setSpecs] = useState(vehicle?.specs ?? '')
  const [image, setImage] = useState(vehicle?.image ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    setError('')
    if (!name.trim()) return setError('Please enter the vehicle name.')
    if (!price || Number(price) <= 0) return setError('Please enter a daily price above 0.')

    const details = {
      name: name.trim(),
      type,
      price: Number(price),
      status,
      specs: specs.trim(),
      image: image.trim(),
    }

    setSaving(true)
    try {
      const res = editing
        ? await api.updateVehicle(vehicle!._id, details)
        : await api.addVehicle(details)
      onSaved(res.vehicle, res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="auth-modal dash-modal" role="dialog" aria-modal="true" aria-labelledby="vehicle-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <span className="kicker">{editing ? 'Edit listing' : 'New listing'}</span>
        <h2 id="vehicle-title">{editing ? 'Update vehicle.' : 'Add a vehicle.'}</h2>
        <p className="auth-intro">
          {editing ? 'Change the details renters see.' : 'Tell renters about the ride you are listing.'}
        </p>

        <label className="auth-label">
          Vehicle name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Honda City" />
        </label>

        <div className="dash-form-row">
          <label className="auth-label">
            Type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {VEHICLE_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="auth-label">
            Price per day (₹)
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="1500"
            />
          </label>
        </div>

        <label className="auth-label">
          Details <em>(optional)</em>
          <input value={specs} onChange={(e) => setSpecs(e.target.value)} placeholder="5 seats · Automatic" />
        </label>

        <label className="auth-label">
          Photo link <em>(optional)</em>
          <input value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://… — leave empty for a default photo" />
        </label>

        <label className="auth-label">
          Availability
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>Available</option>
            <option>Rented</option>
          </select>
        </label>

        {error && <p role="alert" className="auth-error">{error}</p>}

        <button className="button button-teal full-button" disabled={saving} onClick={submit}>
          {saving ? 'Saving...' : editing ? 'Save changes' : 'Add vehicle'}
          {!saving && <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  )
}
