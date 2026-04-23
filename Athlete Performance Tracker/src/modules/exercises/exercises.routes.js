const express = require("express");
const { body, param, query } = require("express-validator");

const db = require("../../config/db");
const authMiddleware = require("../../middleware/auth");
const validate = require("../../middleware/validate");

const router = express.Router();

// ─── GET /api/exercises ────────────────────────────────────────────────────
// Public endpoint - no auth required
router.get(
  "/",
  [
    query("category")
      .optional()
      .isIn(["strength", "cardio", "flexibility"])
      .withMessage("Category must be strength, cardio, or flexibility"),
  ],
  validate,
  (req, res, next) => {
    try {
      const { category } = req.query;
      const data = db.getExercises(category);
      return res.status(200).json({ data });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/workouts/:workoutId/exercises ───────────────────────────────
// Note: This route is mounted under /api/workouts/:workoutId/exercises
// but we define a special route handler here and export it for use in the workouts router
router.post(
  "/workouts/:workoutId/exercises",
  authMiddleware,
  [
    param("workoutId").isInt({ min: 1 }).withMessage("Workout ID must be a positive integer"),
    body("exerciseId").notEmpty().withMessage("exerciseId is required").isInt({ min: 1 }).withMessage("exerciseId must be a positive integer"),
    body("sets").notEmpty().withMessage("sets is required").isInt({ min: 1 }).withMessage("sets must be a positive integer"),
    body("reps").notEmpty().withMessage("reps is required").isInt({ min: 1 }).withMessage("reps must be a positive integer"),
    body("weightKg").optional().isFloat({ min: 0 }).withMessage("weightKg must be a non-negative number"),
    body("durationSecs").optional().isInt({ min: 0 }).withMessage("durationSecs must be a non-negative integer"),
  ],
  validate,
  (req, res, next) => {
    try {
      const workoutId = parseInt(req.params.workoutId);
      const { exerciseId, sets, reps, weightKg, durationSecs } = req.body;

      const workout = db.findWorkoutById(workoutId);
      if (!workout) {
        return res.status(404).json({ status: "error", code: 404, message: "Workout not found.", details: null });
      }
      if (workout.athleteId !== req.user.id) {
        return res.status(403).json({ status: "error", code: 403, message: "Access denied.", details: null });
      }

      const exercise = db.findExerciseById(exerciseId);
      if (!exercise) {
        return res.status(404).json({ status: "error", code: 404, message: "Exercise not found in library.", details: null });
      }

      const log = db.createExerciseLog({
        workoutId,
        athleteId: req.user.id,
        exerciseId: parseInt(exerciseId),
        sets: parseInt(sets),
        reps: parseInt(reps),
        weightKg: weightKg ? parseFloat(weightKg) : null,
        durationSecs: durationSecs ? parseInt(durationSecs) : null,
      });

      // Update personal best in stats if weight is provided
      if (weightKg) {
        db.upsertPersonalBest(req.user.id, exerciseId, parseFloat(weightKg), workout.date);
      }

      return res.status(201).json(log);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
