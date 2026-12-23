const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      enum: ["Bike", "Scooter", "Car", "SUV", "Luxury"],
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["Available", "Rented"],
      default: "Available",
    },

    // --- optional fields added for owner listings ---
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    specs: {
      type: String,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Vehicle", vehicleSchema);
