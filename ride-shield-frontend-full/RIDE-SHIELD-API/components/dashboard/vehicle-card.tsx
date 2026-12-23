import type { ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import type { Vehicle } from '@/lib/types'
import { money, ownerName, vehicleImage } from './ui'

// Same card as the home page's "Popular near you" grid.
export function VehicleCard({
  vehicle,
  showOwner,
  children,
}: {
  vehicle: Vehicle
  showOwner?: boolean
  children?: ReactNode
}) {
  return (
    <article className="vehicle-card">
      <div className="vehicle-image">
        <img src={vehicleImage(vehicle)} alt={vehicle.name} />
        <span className={`verified-pill ${vehicle.status === 'Rented' ? 'is-rented' : ''}`}>
          <ShieldCheck size={12} /> {vehicle.status}
        </span>
      </div>
      <div className="vehicle-info">
        <div className="vehicle-title">
          <div>
            <h3>{vehicle.name}</h3>
            <span>{vehicle.type}</span>
          </div>
        </div>
        <div className="vehicle-meta">
          <span>
            {vehicle.specs || (showOwner ? `Listed by ${ownerName(vehicle)}` : '')}
          </span>
          <strong>{money(vehicle.price)}<small>/ day</small></strong>
        </div>
        {children}
      </div>
    </article>
  )
}
