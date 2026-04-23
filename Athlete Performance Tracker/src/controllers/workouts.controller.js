const { pool } = require('../config/db');
const { AppError } = require('../middleware/error.middleware');

// POST /api/workouts
const createWorkout = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    const { title, date, durationMinutes, notes } = req.body;

    const workoutDate = new Date(date);
    const today = new Date();
    const isFuture = workoutDate > today;

    const [result] = await pool.query(
      'INSERT INTO workouts (athlete_id, title, date, duration_minutes, notes) VALUES (?, ?, ?, ?, ?)',
      [athleteId, title.trim(), date, durationMinutes, notes || null]
    );

    const response = {
      id: result.insertId,
      athleteId,
      title: title.trim(),
      date,
      durationMinutes,
      notes: notes || null,
    };

    if (isFuture) {
      response.warning = 'Workout date is in the future.';
    }

    return res.status(201).json(response);
  } catch (err) {
    next(err);
  }
};

// GET /api/workouts
const getWorkouts = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    let { from, to, limit = 10, page = 1 } = req.query;

    limit = parseInt(limit);
    page = parseInt(page);

    if (isNaN(limit) || limit < 1 || isNaN(page) || page < 1) {
      throw new AppError('Invalid pagination parameters.', 400);
    }

    const offset = (page - 1) * limit;
    let query = 'SELECT id, title, date, duration_minutes, notes FROM workouts WHERE athlete_id = ?';
    const params = [athleteId];

    if (from) {
      query += ' AND date >= ?';
      params.push(from);
    }
    if (to) {
      query += ' AND date <= ?';
      params.push(to);
    }

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM workouts WHERE athlete_id = ?${from ? ' AND date >= ?' : ''}${to ? ' AND date <= ?' : ''}`,
      [athleteId, ...(from ? [from] : []), ...(to ? [to] : [])]
    );

    query += ' ORDER BY date DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [workouts] = await pool.query(query, params);

    return res.status(200).json({
      total: countResult[0].total,
      page,
      data: workouts,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/workouts/:id
const getWorkoutById = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    const workoutId = parseInt(req.params.id);

    const [workouts] = await pool.query(
      'SELECT * FROM workouts WHERE id = ?',
      [workoutId]
    );

    if (workouts.length === 0) {
      throw new AppError('Workout not found.', 404);
    }

    const workout = workouts[0];

    if (workout.athlete_id !== athleteId && req.user.role !== 'admin') {
      // Allow coach if assigned
      if (req.user.role === 'coach') {
        const [assign] = await pool.query(
          'SELECT id FROM coach_athletes WHERE coach_id = ? AND athlete_id = ?',
          [athleteId, workout.athlete_id]
        );
        if (assign.length === 0) throw new AppError('Access forbidden.', 403);
      } else {
        throw new AppError('Access forbidden.', 403);
      }
    }

    const [exercises] = await pool.query(
      `SELECT el.id, el.exercise_id, e.name, el.sets, el.reps, el.weight_kg, el.duration_secs
       FROM exercise_logs el
       JOIN exercises e ON el.exercise_id = e.id
       WHERE el.workout_id = ?`,
      [workoutId]
    );

    return res.status(200).json({
      id: workout.id,
      title: workout.title,
      date: workout.date,
      durationMinutes: workout.duration_minutes,
      notes: workout.notes,
      exercises,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/workouts/:id
const updateWorkout = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    const workoutId = parseInt(req.params.id);

    const [workouts] = await pool.query('SELECT * FROM workouts WHERE id = ?', [workoutId]);
    if (workouts.length === 0) throw new AppError('Workout not found.', 404);
    if (workouts[0].athlete_id !== athleteId) throw new AppError('Access forbidden.', 403);

    const { title, durationMinutes, notes } = req.body;
    const updates = [];
    const values = [];

    if (title !== undefined) { updates.push('title = ?'); values.push(title.trim()); }
    if (durationMinutes !== undefined) { updates.push('duration_minutes = ?'); values.push(durationMinutes); }
    if (notes !== undefined) { updates.push('notes = ?'); values.push(notes); }

    values.push(workoutId);
    await pool.query(`UPDATE workouts SET ${updates.join(', ')} WHERE id = ?`, values);

    const [updated] = await pool.query('SELECT * FROM workouts WHERE id = ?', [workoutId]);

    return res.status(200).json({ message: 'Workout updated', workout: updated[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/workouts/:id
const deleteWorkout = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    const workoutId = parseInt(req.params.id);

    const [workouts] = await pool.query('SELECT * FROM workouts WHERE id = ?', [workoutId]);
    if (workouts.length === 0) throw new AppError('Workout not found.', 404);
    if (workouts[0].athlete_id !== athleteId) throw new AppError('Access forbidden.', 403);

    await pool.query('DELETE FROM workouts WHERE id = ?', [workoutId]);

    return res.status(200).json({ message: 'Workout deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createWorkout, getWorkouts, getWorkoutById, updateWorkout, deleteWorkout };
