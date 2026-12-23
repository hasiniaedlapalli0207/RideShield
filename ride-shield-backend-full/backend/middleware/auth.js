const mongoose = require("mongoose");
const User = require("../models/user");

// Identifies the caller from the `x-user-id` header that the frontend sends
// (the id returned by /api/login). Does nothing if the header is missing, so
// public routes keep working.
async function attachUser(req, res, next) {
  const id = req.header("x-user-id");

  if (id && mongoose.isValidObjectId(id)) {
    req.user = await User.findById(id).select("-password");
  }

  next();
}

// Use after attachUser on routes that need a logged-in user with a given role.
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Please log in to continue" });
  }

  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      message: "You do not have permission to do this",
    });
  }

  next();
};

module.exports = { attachUser, requireRole };
