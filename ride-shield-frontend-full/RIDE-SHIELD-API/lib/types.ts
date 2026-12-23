export type Role = 'student' | 'owner' | 'admin'

export type SessionUser = {
  id: string
  name: string
  email: string
  role: Role
}

export type AppUser = {
  _id: string
  name: string
  email: string
  role: Role
  createdAt?: string
}

export type VehicleType = 'Car' | 'SUV' | 'Bike' | 'Scooter' | 'Luxury'
export type VehicleStatus = 'Available' | 'Rented'

export type Vehicle = {
  _id: string
  name: string
  type: VehicleType
  price: number
  status: VehicleStatus
  specs?: string
  image?: string
  owner?: { _id: string; name: string } | string | null
}

export type VehicleInput = {
  name: string
  type: string
  price: number
  status?: string
  specs?: string
  image?: string
}

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Rejected'
  | 'Cancelled'
  | 'Completed'

export type Booking = {
  _id: string
  vehicle: { _id: string; name: string; type: string; price: number; image?: string } | null
  renter: { _id: string; name: string; email: string } | null
  owner: { _id: string; name: string; email: string } | null
  startDate: string
  endDate: string
  days: number
  totalPrice: number
  status: BookingStatus
  createdAt: string
}
