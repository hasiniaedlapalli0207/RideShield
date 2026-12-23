const express = require("express");

const User = require("../models/user");
const { issueOtp, checkOtp, resendWaitSeconds } = require("../utils/otp");

const router = express.Router();

// =========================
// VERIFY OTP   body: { email, otp }
// =========================
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Please enter the 6-digit code" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isVerified !== false) {
      return res.json({ message: "Email already verified. You can log in." });
    }

    const result = await checkOtp(user, otp);

    if (!result.ok) {
      return res.status(result.status).json({ message: result.message });
    }

    user.isVerified = true;
    user.otpHash = undefined;
    user.otpExpires = undefined;
    user.otpAttempts = 0;
    await user.save();

    res.json({ message: "Email verified. You can now log in." });
  } catch (error) {
    res.status(500).json({
      message: "Verification failed",
      error: error.message,
    });
  }
});

// =========================
// RESEND OTP   body: { email }
// =========================
router.post("/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isVerified !== false) {
      return res.status(400).json({ message: "This email is already verified" });
    }

    const wait = resendWaitSeconds(user);

    if (wait > 0) {
      return res.status(429).json({
        message: `Please wait ${wait} seconds before requesting a new code`,
      });
    }

    await issueOtp(user);

    res.json({ message: "A new verification code has been sent." });
  } catch (error) {
    res.status(500).json({
      message: "Could not resend the code",
      error: error.message,
    });
  }
});

module.exports = router;
