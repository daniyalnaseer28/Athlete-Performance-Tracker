const express = require("express");
const { body, param, query } = require("express-validator");

const db = require("../../config/db");
const authMiddleware = require("../../middleware/auth");
const validate = require("../../middleware/validate");

const router = express.Router();

// ─── POST /api/workouts ────────────────────────────────────────────────────
router.post(
  "/",
  authMiddleware,
  [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("date")
      .notEmpty().withMessage("Date is required")
      .isISO8601().withMessage("Date must be a valid ISO8601 date"),
    body("durationMinutes")
      .notEmpty().withMessage("Duration is required")
      .isInt({ min: 1 }).withMessage("Duration must be a positive integer"),
    body("notes").optional().trim(),
  ],
  validate,
  (req, res, next) => {
    try {
      const { title, date, durationMinutes, notes } = req.body;
      const athleteId = req.user.id;

      const workout = db.createWorkout({
        athleteId,
        title,
        date,
        durationMinutes: parseInt(durationMinutes),
        notes: notes || "",
      });

      return res.status(201).json(workout);
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /api/workouts ─────────────────────────────────────────────────────
router.get(
  "/",
  authMiddleware,
  [
    query("from").optional().isISO8601().withMessage("'from' must be a valid date"),
    query("to").optional().isISO8601().withMessage("'to' must be a valid date"),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  ],
  validate,
  (req, res, next) => {
    try {
      const athleteId = req.user.id;
      const { from, to } = req.query;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const allWorkouts = db.getWorkoutsByAthlete(athleteId, { from, to });
      const total = allWorkouts.length;
      const start = (page - 1) * limit;
      const data = allWorkouts.slice(start, start + limit).map((w) => ({
        id: w.id,
        title: w.title,
        date: w.date,
        durationMinutes: w.durationMinutes,
      }));

      return res.status(200).json({ total, page, data });
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /api/workouts/:id ─────────────────────────────────────────────────
router.get(
  "/:id",
  authMiddleware,
  [param("id").isInt({ min: 1 }).withMessage("Workout ID must be a positive integer")],
  validate,
  (req, res, next) => {
    try {
      const workout = db.findWorkoutById(req.params.id);

      if (!workout) {
        return res.status(404).json({
          status: "error",
          code: 404,
          message: "Workout not found.",
          details: null,
        });
      }

      if (workout.athleteId !== req.user.id) {
        return res.status(403).json({
          status: "error",
          code: 403,
          message: "Access denied. This workout does not belong to you.",
          details: null,
        });
      }

      const logs = db.getExerciseLogsByWorkout(workout.id);
      const exercises = logs.map((log) => {
        const ex = db.findExerciseById(log.exerciseId);
        return {
          exerciseId: log.exerciseId,
          name: ex ? ex.name : "Unknown",
          sets: log.sets,
          reps: log.reps,
          weightKg: log.weightKg,
          durationSecs: log.durationSecs,
        };
      });

      return res.status(200).json({ ...workout, exercises });
    } catch (err) {
      next(err);
    }
  }
);

// ─── PUT /api/workouts/:id ─────────────────────────────────────────────────
router.put(
  "/:id",
  authMiddleware,
  [
    param("id").isInt({ min: 1 }).withMessage("Workout ID must be a positive integer"),
    body("title").optional().trim().notEmpty().withMessage("Title cannot be empty"),
    body("durationMinutes").optional().isInt({ min: 1 }).withMessage("Duration must be a positive integer"),
    body("notes").optional().trim(),
    body("date").optional().isISO8601().withMessage("Date must be a valid ISO8601 date"),
  ],
  validate,
  (req, res, next) => {
    try {
      const workout = db.findWorkoutById(req.params.id);

      if (!workout) {
        return res.status(404).json({ status: "error", code: 404, message: "Workout not found.", details: null });
      }
      if (workout.athleteId !== req.user.id) {
        return res.status(403).json({ status: "error", code: 403, message: "Access denied.", details: null });
      }

      const { title, durationMinutes, notes, date } = req.body;
      if (!title && !durationMinutes && notes === undefined && !date) {
        return res.status(400).json({ status: "error", code: 400, message: "No fields provided to update.", details: null });
      }

      const updates = {};
      if (title) updates.title = title;
      if (durationMinutes) updates.durationMinutes = parseInt(durationMinutes);
      if (notes !== undefined) updates.notes = notes;
      if (date) updates.date = date;

      const updated = db.updateWorkout(workout.id, updates);
      return res.status(200).json({ message: "Workout updated.", workout: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ─── DELETE /api/workouts/:id ──────────────────────────────────────────────
router.delete(
  "/:id",
  authMiddleware,
  [param("id").isInt({ min: 1 }).withMessage("Workout ID must be a positive integer")],
  validate,
  (req, res, next) => {
    try {
      const workout = db.findWorkoutById(req.params.id);

      if (!workout) {
        return res.status(404).json({ status: "error", code: 404, message: "Workout not found.", details: null });
      }
      if (workout.athleteId !== req.user.id) {
        return res.status(403).json({ status: "error", code: 403, message: "Access denied.", details: null });
      }

      db.deleteWorkout(workout.id);
      return res.status(200).json({ message: "Workout deleted successfully." });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
