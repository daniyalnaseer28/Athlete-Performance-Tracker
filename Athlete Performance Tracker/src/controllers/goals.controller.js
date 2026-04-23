const { pool } = require('../config/db');
const { AppError } = require('../middleware/error.middleware');

// POST /api/goals
const createGoal = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    const { exerciseId, description, targetValue, unit, deadline } = req.body;

    const deadlineDate = new Date(deadline);
    if (deadlineDate <= new Date()) {
      throw new AppError('Deadline must be a future date.', 422);
    }

    if (exerciseId) {
      const [ex] = await pool.query('SELECT id FROM exercises WHERE id = ?', [exerciseId]);
      if (ex.length === 0) throw new AppError('Exercise not found.', 404);
    }

    const [result] = await pool.query(
      'INSERT INTO goals (athlete_id, exercise_id, description, target_value, unit, deadline) VALUES (?, ?, ?, ?, ?, ?)',
      [athleteId, exerciseId || null, description, targetValue, unit, deadline]
    );

    return res.status(201).json({
      id: result.insertId,
      description,
      targetValue,
      unit,
      deadline,
      achieved: false,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/goals
const getGoals = async (req, res, next) => {
  try {
    const athleteId = req.user.id;

    const [goals] = await pool.query(
      'SELECT * FROM goals WHERE athlete_id = ? ORDER BY created_at DESC',
      [athleteId]
    );

    // Compute current value for exercise-linked goals
    const enrichedGoals = await Promise.all(goals.map(async (goal) => {
      let currentValue = goal.current_value || 0;

      if (goal.exercise_id) {
        const [stat] = await pool.query(
          'SELECT max_weight_kg, max_reps FROM stats WHERE athlete_id = ? AND exercise_id = ?',
          [athleteId, goal.exercise_id]
        );
        if (stat.length > 0) {
          currentValue = goal.unit === 'reps' ? stat[0].max_reps : stat[0].max_weight_kg;
        }
      }

      const achieved = goal.achieved || currentValue >= goal.target_value;

      return {
        id: goal.id,
        description: goal.description,
        targetValue: goal.target_value,
        currentValue,
        unit: goal.unit,
        achieved,
        deadline: goal.deadline,
      };
    }));

    return res.status(200).json({ data: enrichedGoals });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/goals/:id/achieve
const achieveGoal = async (req, res, next) => {
  try {
    const athleteId = req.user.id;
    const goalId = parseInt(req.params.id);

    const [goals] = await pool.query('SELECT * FROM goals WHERE id = ?', [goalId]);
    if (goals.length === 0) throw new AppError('Goal not found.', 404);

    const goal = goals[0];
    if (goal.athlete_id !== athleteId) throw new AppError('Access forbidden.', 403);
    if (goal.achieved) throw new AppError('Goal is already marked as achieved.', 409);

    await pool.query(
      'UPDATE goals SET achieved = TRUE, achieved_at = NOW() WHERE id = ?',
      [goalId]
    );

    return res.status(200).json({ message: 'Goal marked as achieved', goalId });
  } catch (err) {
    next(err);
  }
};

module.exports = { createGoal, getGoals, achieveGoal };
