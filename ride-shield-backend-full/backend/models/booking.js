const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },

    renter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Copied from the vehicle at booking time so owners see their bookings
    // even if the vehicle is later edited.
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },

    days: { type: Number, required: true },
    totalPrice: { type: Number, required: true },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Rejected", "Cancelled", "Completed"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Booking", bookingSchema);
