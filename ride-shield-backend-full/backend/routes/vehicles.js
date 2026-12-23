const express = require("express");
const mongoose = require("mongoose");

const Vehicle = require("../models/vehicle");
const Booking = require("../models/booking");
const { requireRole } = require("../middleware/auth");

const router = express.Router();

const ACTIVE_BOOKING = ["Pending", "Confirmed"];

// Owners may only touch their own vehicles; admins may touch any.
function canManage(user, vehicle) {
  return (
    user.role === "admin" ||
    (vehicle.owner && String(vehicle.owner) === String(user._id))
  );
}

// =========================
// GET VEHICLES (public)
// optional: ?owner=<userId>
// =========================
router.get("/", async (req, res) => {
  try {
    const filter = {};

    if (req.query.owner && mongoose.isValidObjectId(req.query.owner)) {
      filter.owner = req.query.owner;
    }

    const vehicles = await Vehicle.find(filter)
      .populate("owner", "name")
      .sort({ createdAt: -1 });

    res.json(vehicles);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch vehicles",
      error: error.message,
    });
  }
});

// =========================
// ADD VEHICLE (owner / admin)
// =========================
router.post("/", requireRole("owner", "admin"), async (req, res) => {
  try {
    const { name, type, price, status, specs, image, ownerId } = req.body;

    if (!name || !type || !price) {
      return res.status(400).json({
        message: "Please fill all vehicle details",
      });
    }

    if (Number(price) <= 0) {
      return res.status(400).json({
        message: "Price must be greater than 0",
      });
    }

    // Owners always list under themselves; admins may pick an owner.
    const owner =
      req.user.role === "admin" && ownerId && mongoose.isValidObjectId(ownerId)
        ? ownerId
        : req.user._id;

    const vehicle = await Vehicle.create({
      name: String(name).trim(),
      type,
      price: Number(price),
      status: status || "Available",
      specs: specs || "",
      image: image || "",
      owner,
    });

    res.status(201).json({
      message: "Vehicle added successfully",
      vehicle,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to add vehicle",
      error: error.message,
    });
  }
});

// =========================
// UPDATE VEHICLE (its owner / admin)
// =========================
router.put("/:id", requireRole("owner", "admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    const vehicle = await Vehicle.findById(id);

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    if (!canManage(req.user, vehicle)) {
      return res.status(403).json({
        message: "You can only edit your own vehicles",
      });
    }

    const { name, type, price, status, specs, image } = req.body;

    if (name !== undefined) vehicle.name = String(name).trim();
    if (type !== undefined) vehicle.type = type;
    if (price !== undefined) {
      if (Number(price) <= 0) {
        return res.status(400).json({
          message: "Price must be greater than 0",
        });
      }
      vehicle.price = Number(price);
    }
    if (status !== undefined) vehicle.status = status;
    if (specs !== undefined) vehicle.specs = specs;
    if (image !== undefined) vehicle.image = image;

    await vehicle.save();

    res.json({
      message: "Vehicle updated successfully",
      vehicle,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update vehicle",
      error: error.message,
    });
  }
});

// =========================
// DELETE VEHICLE (its owner / admin)
// =========================
router.delete("/:id", requireRole("owner", "admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    const vehicle = await Vehicle.findById(id);

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    if (!canManage(req.user, vehicle)) {
      return res.status(403).json({
        message: "You can only delete your own vehicles",
      });
    }

    const activeBookings = await Booking.countDocuments({
      vehicle: vehicle._id,
      status: { $in: ACTIVE_BOOKING },
      endDate: { $gte: new Date() },
    });

    if (activeBookings > 0) {
      return res.status(409).json({
        message:
          "This vehicle has active bookings. Resolve them before deleting.",
      });
    }

    await vehicle.deleteOne();

    res.json({ message: "Vehicle deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete vehicle",
      error: error.message,
    });
  }
});

module.exports = router;
