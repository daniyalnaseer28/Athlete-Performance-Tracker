const express = require('express');
const router = express.Router();
const {
  createWorkout, getWorkouts, getWorkoutById, updateWorkout, deleteWorkout,
} = require('../controllers/workouts.controller');
const { logExercise } = require('../controllers/exercises.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const {
  validate, createWorkoutSchema, updateWorkoutSchema, exerciseLogSchema,
} = require('../middleware/validate.middleware');

router.post('/', authMiddleware, validate(createWorkoutSchema), createWorkout);
router.get('/', authMiddleware, getWorkouts);
router.get('/:id', authMiddleware, getWorkoutById);
router.put('/:id', authMiddleware, validate(updateWorkoutSchema), updateWorkout);
router.delete('/:id', authMiddleware, deleteWorkout);

// Exercise log within a workout
router.post('/:workoutId/exercises', authMiddleware, validate(exerciseLogSchema), logExercise);

module.exports = router;
