import { getUser } from "./session";
import type { Booking, Vehicle, VehicleInput, AppUser } from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed: ${response.status}`);
  }

  return data as T;
}

// Sends the logged-in user's id so the backend can check their role.
function userHeader(): Record<string, string> {
  const user = getUser();
  return user ? { "x-user-id": user.id } : {};
}

export const api = {
  register: (details: {
    name: string;
    email: string;
    password: string;
    role?: string;
  }) =>
    request("/register", {
      method: "POST",
      body: JSON.stringify(details),
    }),

  verifyOtp: (details: { email: string; otp: string }) =>
    request("/verify-otp", {
      method: "POST",
      body: JSON.stringify(details),
    }),

  resendOtp: (details: { email: string }) =>
    request("/resend-otp", {
      method: "POST",
      body: JSON.stringify(details),
    }),

  login: (details: {
    email: string;
    password: string;
    role?: string;
  }) =>
    request("/login", {
      method: "POST",
      body: JSON.stringify(details),
    }),

  // ---------- Vehicles ----------
  getVehicles: () => request("/vehicles"),

  addVehicle: (details: VehicleInput) =>
    request<{ message: string; vehicle: Vehicle }>("/vehicles", {
      method: "POST",
      headers: userHeader(),
      body: JSON.stringify(details),
    }),

  updateVehicle: (id: string, details: Partial<VehicleInput>) =>
    request<{ message: string; vehicle: Vehicle }>(
      `/vehicles/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        headers: userHeader(),
        body: JSON.stringify(details),
      }
    ),

  deleteVehicle: (id: string) =>
    request<{ message: string }>(`/vehicles/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: userHeader(),
    }),

  // ---------- Bookings ----------
  getBookings: () =>
    request<Booking[]>("/bookings", { headers: userHeader() }),

  createBooking: (details: {
    vehicleId: string;
    startDate: string;
    endDate: string;
  }) =>
    request<{ message: string; booking: Booking }>("/bookings", {
      method: "POST",
      headers: userHeader(),
      body: JSON.stringify(details),
    }),

  updateBookingStatus: (id: string, status: string) =>
    request<{ message: string; booking: Booking }>(
      `/bookings/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: userHeader(),
        body: JSON.stringify({ status }),
      }
    ),

  // ---------- Users (admin) ----------
  getUsers: () => request<AppUser[]>("/users", { headers: userHeader() }),

  deleteUser: (id: string) =>
    request<{ message: string }>(`/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: userHeader(),
    }),
};
