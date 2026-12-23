const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/user");
const Vehicle = require("./models/vehicle");
const { attachUser, requireRole } = require("./middleware/auth");
const vehicleRoutes = require("./routes/vehicles");
const bookingRoutes = require("./routes/bookings");
const otpRoutes = require("./routes/otp");
const { issueOtp } = require("./utils/otp");

const app = express();

app.use(cors());
app.use(express.json());
app.use(attachUser); // reads x-user-id header, sets req.user
app.use("/api", otpRoutes); // /api/verify-otp, /api/resend-otp


// =========================
// HOME
// =========================

app.get("/", (req, res) => {
  res.send("RideShield Backend is running!");
});


// =========================
// REGISTER
// =========================

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill all fields",
      });
    }

    const safeRole = ["student", "owner"].includes(role) ? role : "student";
    const hashedPassword = await bcrypt.hash(password, 10);

    const existingUser = await User.findOne({ email });

    let user;

    if (existingUser) {
      // Signed up before but never verified: let them start again.
      if (existingUser.isVerified !== false) {
        return res.status(400).json({
          message: "User already exists",
        });
      }

      existingUser.name = name;
      existingUser.password = hashedPassword;
      existingUser.role = safeRole;
      user = existingUser;
    } else {
      user = new User({
        name,
        email,
        password: hashedPassword,
        role: safeRole,
        isVerified: false,
      });
    }

    await user.save();

    // Email a 6-digit code (printed in this terminal if email isn't set up)
    await issueOtp(user);

    res.status(201).json({
      message: "Registration successful. Enter the 6-digit code we sent to your email.",
      email: user.email,
    });

  } catch (error) {
    res.status(500).json({
      message: "Registration failed",
      error: error.message,
    });
  }
});


// =========================
// LOGIN
// =========================

app.post("/api/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter email and password",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Incorrect password",
      });
    }

    if (user.isVerified === false) {
      return res.status(403).json({
        message: "Please verify your email first. Register again to get a new code.",
      });
    }

    if (role && user.role !== role) {
      return res.status(401).json({
        message: `This account is registered as ${user.role}`,
      });
    }

    res.json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
});


// =========================
// GET ALL USERS
// =========================

app.get("/api/users", requireRole("admin"), async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.json(users);

  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch users",
      error: error.message,
    });
  }
});


// =========================
// DELETE USER
// =========================

app.delete("/api/users/:id", requireRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      message: "User deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to delete user",
      error: error.message,
    });
  }
});


// =========================
// VEHICLES  (see routes/vehicles.js)
// =========================

app.use("/api/vehicles", vehicleRoutes);


// =========================
// BOOKINGS  (see routes/bookings.js)
// =========================

app.use("/api/bookings", bookingRoutes);


// =========================
// MONGODB CONNECTION
// =========================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully");

    app.listen(process.env.PORT || 5000, () => {
      console.log(
        `Server running on http://localhost:${process.env.PORT || 5000}`
      );
    });
  })
  .catch((error) => {
    console.log(
      "MongoDB connection failed:",
      error.message
    );
});