const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      // "owner" added so vehicle owners can register and list vehicles
      enum: ["student", "owner", "admin"],
      default: "student",
    },

    // --- email verification (OTP) ---
    // Accounts created before OTP existed have no value here and can log in.
    isVerified: { type: Boolean },
    otpHash: { type: String },
    otpExpires: { type: Date },
    otpAttempts: { type: Number, default: 0 },
    otpSentAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
