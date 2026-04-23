const { pool } = require('../config/db');
const { AppError } = require('../middleware/error.middleware');

// GET /api/exercises
const getExercises = async (req, res, next) => {
  try {
    const { category } = req.query;
    const validCategories = ['strength', 'cardio', 'flexibility'];

    let query = 'SELECT id, name, category, muscle_group FROM exercises';
    const params = [];

    if (category) {
      if (!validCategories.includes(category)) {
        throw new AppError(`Invalid category. Must be one of: ${validCategories.join(', ')}`, 400);
      }
      query += ' WHERE category = ?';
      params.push(category);
    }

    query += ' ORDER BY category, name';
    const [exercises] = await pool.query(query, params);

    return res.status(200).json({ data: exercises });
  } catch (err) {
    next(err);
  }
};

// POST /api/workouts/:workoutId/exercises
const logExercise = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    const workoutId = parseInt(req.params.workoutId);
    const { exerciseId, sets, reps, weightKg = 0, durationSecs = 0 } = req.body;

    // Verify workout belongs to athlete
    const [workouts] = await pool.query(
      'SELECT * FROM workouts WHERE id = ? AND athlete_id = ?',
      [workoutId, athleteId]
    );
    if (workouts.length === 0) {
      throw new AppError('Workout not found or does not belong to you.', 404);
    }

    // Verify exercise exists
    const [exercises] = await pool.query('SELECT id FROM exercises WHERE id = ?', [exerciseId]);
    if (exercises.length === 0) {
      throw new AppError('Exercise not found in library.', 404);
    }

    const [result] = await pool.query(
      'INSERT INTO exercise_logs (workout_id, exercise_id, sets, reps, weight_kg, duration_secs) VALUES (?, ?, ?, ?, ?, ?)',
      [workoutId, exerciseId, sets, reps, weightKg, durationSecs]
    );

    // Update personal best in stats table
    const [existing] = await pool.query(
      'SELECT * FROM stats WHERE athlete_id = ? AND exercise_id = ?',
      [athleteId, exerciseId]
    );

    if (existing.length === 0) {
      await pool.query(
        'INSERT INTO stats (athlete_id, exercise_id, max_weight_kg, max_reps, personal_best_date) VALUES (?, ?, ?, ?, CURDATE())',
        [athleteId, exerciseId, weightKg, reps]
      );
    } else {
      const current = existing[0];
      const newMaxWeight = Math.max(current.max_weight_kg, weightKg);
      const newMaxReps = Math.max(current.max_reps, reps);
      if (newMaxWeight > current.max_weight_kg || newMaxReps > current.max_reps) {
        await pool.query(
          'UPDATE stats SET max_weight_kg = ?, max_reps = ?, personal_best_date = CURDATE() WHERE athlete_id = ? AND exercise_id = ?',
          [newMaxWeight, newMaxReps, athleteId, exerciseId]
        );
      }
    }

    return res.status(201).json({
      id: result.insertId,
      workoutId,
      exerciseId,
      sets,
      reps,
      weightKg,
      durationSecs,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getExercises, logExercise };
