const express = require("express");
const { body, param } = require("express-validator");

const db = require("../../config/db");
const authMiddleware = require("../../middleware/auth");
const validate = require("../../middleware/validate");

const router = express.Router();

// ─── GET /api/users/:id ────────────────────────────────────────────────────
router.get(
  "/:id",
  authMiddleware,
  [param("id").isInt({ min: 1 }).withMessage("User ID must be a positive integer")],
  validate,
  (req, res, next) => {
    try {
      const targetId = parseInt(req.params.id);
      const requesterId = req.user.id;
      const requesterRole = req.user.role;

      // Check access: own profile, or coach viewing their athlete
      const isOwner = requesterId === targetId;
      let isAssignedCoach = false;

      if (requesterRole === "coach") {
        const assignment = db.findAssignment(requesterId, targetId);
        isAssignedCoach = !!assignment;
      }

      if (!isOwner && !isAssignedCoach && requesterRole !== "admin") {
        return res.status(403).json({
          status: "error",
          code: 403,
          message: "You do not have permission to view this profile.",
          details: null,
        });
      }

      const user = db.findUserById(targetId);
      if (!user) {
        return res.status(404).json({
          status: "error",
          code: 404,
          message: "User not found.",
          details: null,
        });
      }

      const { passwordHash, ...safeUser } = user;
      return res.status(200).json(safeUser);
    } catch (err) {
      next(err);
    }
  }
);

// ─── PUT /api/users/:id ────────────────────────────────────────────────────
router.put(
  "/:id",
  authMiddleware,
  [
    param("id").isInt({ min: 1 }).withMessage("User ID must be a positive integer"),
    body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
    body("bio").optional().trim(),
    body("profilePicUrl").optional().trim().isURL().withMessage("Profile picture must be a valid URL"),
  ],
  validate,
  (req, res, next) => {
    try {
      const targetId = parseInt(req.params.id);

      if (req.user.id !== targetId) {
        return res.status(403).json({
          status: "error",
          code: 403,
          message: "You can only update your own profile.",
          details: null,
        });
      }

      const user = db.findUserById(targetId);
      if (!user) {
        return res.status(404).json({
          status: "error",
          code: 404,
          message: "User not found.",
          details: null,
        });
      }

      const { name, bio, profilePicUrl } = req.body;
      if (!name && bio === undefined && !profilePicUrl) {
        return res.status(400).json({
          status: "error",
          code: 400,
          message: "No fields provided to update.",
          details: null,
        });
      }

      const updates = {};
      if (name) updates.name = name;
      if (bio !== undefined) updates.bio = bio;
      if (profilePicUrl) updates.profilePicUrl = profilePicUrl;

      const updated = db.updateUser(targetId, updates);
      const { passwordHash, ...safeUser } = updated;

      return res.status(200).json({ message: "Profile updated.", user: safeUser });
    } catch (err) {
      next(err);
    }
  }
);

// ─── DELETE /api/users/:id ─────────────────────────────────────────────────
router.delete(
  "/:id",
  authMiddleware,
  [param("id").isInt({ min: 1 }).withMessage("User ID must be a positive integer")],
  validate,
  (req, res, next) => {
    try {
      const targetId = parseInt(req.params.id);
      const isOwner = req.user.id === targetId;
      const isAdmin = req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          status: "error",
          code: 403,
          message: "You can only delete your own account.",
          details: null,
        });
      }

      const user = db.findUserById(targetId);
      if (!user) {
        return res.status(404).json({
          status: "error",
          code: 404,
          message: "User not found.",
          details: null,
        });
      }

      db.deleteUser(targetId);
      return res.status(200).json({ message: "Account deleted successfully." });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
