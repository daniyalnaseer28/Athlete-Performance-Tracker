const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body } = require("express-validator");
const rateLimit = require("express-rate-limit");

const db = require("../../config/db");
const authMiddleware = require("../../middleware/auth");
const validate = require("../../middleware/validate");

const router = express.Router();

// Rate limiter for auth routes only
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: {
    status: "error",
    code: 429,
    message: "Too many requests from this IP, please try again after 15 minutes.",
    details: null,
  },
});

// ─── POST /api/auth/register ───────────────────────────────────────────────
router.post(
  "/register",
  authLimiter,
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email")
      .trim()
      .notEmpty().withMessage("Email is required")
      .isEmail().withMessage("Invalid email format")
      .normalizeEmail(),
    body("password")
      .notEmpty().withMessage("Password is required")
      .isLength({ min: 6 }).withMessage("Password must be at least 6 characters")
      .matches(/\d/).withMessage("Password must contain at least one number"),
    body("role")
      .notEmpty().withMessage("Role is required")
      .isIn(["athlete", "coach"]).withMessage("Role must be athlete or coach"),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, password, role } = req.body;

      // Check duplicate email
      if (db.findUserByEmail(email)) {
        return res.status(409).json({
          status: "error",
          code: 409,
          message: "Email is already registered.",
          details: null,
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const user = db.createUser({ name, email, passwordHash, role, bio: "", profilePicUrl: "" });

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      return res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/auth/login ──────────────────────────────────────────────────
router.post(
  "/login",
  authLimiter,
  [
    body("email")
      .trim().notEmpty().withMessage("Email is required")
      .isEmail().withMessage("Invalid email format")
      .normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      const user = db.findUserByEmail(email);
      if (!user) {
        return res.status(401).json({
          status: "error",
          code: 401,
          message: "Invalid credentials.",
          details: null,
        });
      }

      if (user.suspended) {
        return res.status(403).json({
          status: "error",
          code: 403,
          message: "Account has been suspended. Contact support.",
          details: null,
        });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          status: "error",
          code: 401,
          message: "Invalid credentials.",
          details: null,
        });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      return res.status(200).json({
        token,
        user: { id: user.id, name: user.name, role: user.role },
      });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/auth/logout ─────────────────────────────────────────────────
router.post("/logout", authMiddleware, (req, res, next) => {
  try {
    db.blacklistToken(req.token);
    return res.status(200).json({ message: "Logged out successfully." });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
