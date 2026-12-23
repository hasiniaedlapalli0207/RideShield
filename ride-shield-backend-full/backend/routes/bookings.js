const express = require("express");
const mongoose = require("mongoose");

const Booking = require("../models/booking");
const Vehicle = require("../models/vehicle");
const { requireRole } = require("../middleware/auth");

const router = express.Router();

const ACTIVE = ["Pending", "Confirmed"];
const DAY_MS = 24 * 60 * 60 * 1000;

// "2026-11-05" -> Date at UTC midnight (null if invalid)
function parseDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function todayUTC() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
}

function populated(query) {
  return query
    .populate("vehicle", "name type price image")
    .populate("renter", "name email")
    .populate("owner", "name email");
}

// =========================
// LIST BOOKINGS
// renter -> their own, owner -> bookings on their vehicles, admin -> all
// =========================
router.get(
  "/",
  requireRole("student", "owner", "admin"),
  async (req, res) => {
    try {
      const filter = {};

      if (req.user.role === "student") filter.renter = req.user._id;
      if (req.user.role === "owner") filter.owner = req.user._id;

      const bookings = await populated(
        Booking.find(filter).sort({ createdAt: -1 })
      );

      res.json(bookings);
    } catch (error) {
      res.status(500).json({
        message: "Failed to fetch bookings",
        error: error.message,
      });
    }
  }
);

// =========================
// CREATE BOOKING (renter)
// =========================
router.post("/", requireRole("student"), async (req, res) => {
  try {
    const { vehicleId, startDate, endDate } = req.body;

    if (!vehicleId || !mongoose.isValidObjectId(vehicleId)) {
      return res.status(400).json({ message: "Please choose a vehicle" });
    }

    const start = parseDay(startDate);
    const end = parseDay(endDate);

    if (!start || !end) {
      return res.status(400).json({
        message: "Please select both pick-up and return dates",
      });
    }

    if (start < todayUTC()) {
      return res.status(400).json({
        message: "Pick-up date cannot be in the past",
      });
    }

    if (end < start) {
      return res.status(400).json({
        message: "Return date must be on or after the pick-up date",
      });
    }

    const vehicle = await Vehicle.findById(vehicleId);

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    if (vehicle.status !== "Available") {
      return res.status(409).json({
        message: "This vehicle is not available right now",
      });
    }

    // Another pending/confirmed booking overlapping these dates?
    const clash = await Booking.exists({
      vehicle: vehicle._id,
      status: { $in: ACTIVE },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (clash) {
      return res.status(409).json({
        message: "This vehicle is already booked for those dates",
      });
    }

    // Both dates count, so 12th -> 12th is a one-day rental.
    const days = Math.round((end - start) / DAY_MS) + 1;

    const booking = await Booking.create({
      vehicle: vehicle._id,
      renter: req.user._id,
      owner: vehicle.owner,
      startDate: start,
      endDate: end,
      days,
      totalPrice: days * vehicle.price,
    });

    res.status(201).json({
      message: "Booking request sent",
      booking: await populated(Booking.findById(booking._id)),
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create booking",
      error: error.message,
    });
  }
});

// =========================
// UPDATE BOOKING STATUS
// renter: cancel their own booking
// owner / admin: confirm, reject, complete or cancel
// =========================
const OWNER_TRANSITIONS = {
  Pending: ["Confirmed", "Rejected"],
  Confirmed: ["Completed", "Cancelled"],
};

const RENTER_TRANSITIONS = {
  Pending: ["Cancelled"],
  Confirmed: ["Cancelled"],
};

router.patch(
  "/:id/status",
  requireRole("student", "owner", "admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!mongoose.isValidObjectId(id)) {
        return res.status(404).json({ message: "Booking not found" });
      }

      const booking = await Booking.findById(id);

      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }

      const { role, _id } = req.user;
      let allowed;

      if (role === "student") {
        if (String(booking.renter) !== String(_id)) {
          return res.status(403).json({
            message: "You can only change your own bookings",
          });
        }
        allowed = RENTER_TRANSITIONS[booking.status] || [];
      } else {
        if (role === "owner" && String(booking.owner) !== String(_id)) {
          return res.status(403).json({
            message: "This booking is not for one of your vehicles",
          });
        }
        allowed = OWNER_TRANSITIONS[booking.status] || [];
      }

      if (!allowed.includes(status)) {
        return res.status(400).json({
          message: `A ${booking.status.toLowerCase()} booking cannot be changed to ${status}`,
        });
      }

      booking.status = status;
      await booking.save();

      res.json({
        message: `Booking ${status.toLowerCase()}`,
        booking: await populated(Booking.findById(booking._id)),
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to update booking",
        error: error.message,
      });
    }
  }
);

module.exports = router;
