const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const OTP_TTL_MS = 10 * 60 * 1000; // code valid for 10 minutes
const MAX_ATTEMPTS = 5; // wrong guesses before a new code is needed
const RESEND_COOLDOWN_MS = 30 * 1000; // wait between resends

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000)); // always 6 digits
}

// Sends the code by email (Gmail). If EMAIL_USER / EMAIL_PASS are not set in
// .env (or sending fails) the code is printed in this terminal instead, so
// you can still test locally.
async function sendOtpEmail(email, name, otp) {
  const { EMAIL_USER, EMAIL_PASS } = process.env;

  if (EMAIL_USER && EMAIL_PASS) {
    try {
      const nodemailer = require("nodemailer");

      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: EMAIL_USER, pass: EMAIL_PASS },
      });

      await transporter.sendMail({
        from: `"Ride Shield" <${EMAIL_USER}>`,
        to: email,
        subject: "Your Ride Shield verification code",
        text: `Hi ${name},\n\nYour Ride Shield verification code is ${otp}.\nIt expires in 10 minutes.\n\nIf you did not sign up, you can ignore this email.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:420px">
          <h2 style="color:#17263C">Verify your email</h2>
          <p>Hi ${name}, use this code to finish creating your Ride Shield account:</p>
          <p style="font-size:32px;letter-spacing:8px;font-weight:700;color:#397C78">${otp}</p>
          <p style="color:#647184;font-size:13px">It expires in 10 minutes. If you did not sign up, ignore this email.</p>
        </div>`,
      });

      return { sent: true };
    } catch (error) {
      console.log("Could not send OTP email:", error.message);
    }
  }

  console.log(`\n[OTP - email not configured] Code for ${email}: ${otp}\n`);
  return { sent: false };
}

// Creates a new code for the user, stores only its hash, and sends it.
async function issueOtp(user) {
  const otp = generateOtp();

  user.otpHash = await bcrypt.hash(otp, 8);
  user.otpExpires = new Date(Date.now() + OTP_TTL_MS);
  user.otpAttempts = 0;
  user.otpSentAt = new Date();
  await user.save();

  return sendOtpEmail(user.email, user.name, otp);
}

// Checks a code the user typed. Returns { ok, status, message }.
async function checkOtp(user, code) {
  if (!user.otpHash || !user.otpExpires) {
    return { ok: false, status: 400, message: "No code requested. Please resend the code." };
  }

  if (user.otpExpires < new Date()) {
    return { ok: false, status: 400, message: "This code has expired. Please resend a new one." };
  }

  if ((user.otpAttempts || 0) >= MAX_ATTEMPTS) {
    return { ok: false, status: 429, message: "Too many wrong attempts. Please resend a new code." };
  }

  const match = await bcrypt.compare(String(code), user.otpHash);

  if (!match) {
    user.otpAttempts = (user.otpAttempts || 0) + 1;
    await user.save();
    return { ok: false, status: 400, message: "Incorrect code. Please try again." };
  }

  return { ok: true };
}

function resendWaitSeconds(user) {
  if (!user.otpSentAt) return 0;
  const left = RESEND_COOLDOWN_MS - (Date.now() - user.otpSentAt.getTime());
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

module.exports = { issueOtp, checkOtp, resendWaitSeconds };
