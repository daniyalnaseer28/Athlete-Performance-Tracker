const { pool } = require('../config/db');
const { AppError } = require('../middleware/error.middleware');

const checkAthleteAccess = async (requesterId, requesterRole, targetAthleteId) => {
  if (requesterId === targetAthleteId) return;
  if (requesterRole === 'admin') return;

  if (requesterRole === 'coach') {
    const [assignment] = await pool.query(
      'SELECT id FROM coach_athletes WHERE coach_id = ? AND athlete_id = ?',
      [requesterId, targetAthleteId]
    );
    if (assignment.length > 0) return;
  }

  throw new AppError('Access forbidden.', 403);
};

// GET /api/stats/:athleteId/summary
const getSummary = async (req, res, next) => {
  try {
    const athleteId = parseInt(req.params.athleteId);
    await checkAthleteAccess(req.user.id, req.user.role, athleteId);

    const [userCheck] = await pool.query('SELECT id FROM users WHERE id = ? AND role = "athlete"', [athleteId]);
    if (userCheck.length === 0) throw new AppError('Athlete not found.', 404);

    // Total workouts and minutes
    const [totals] = await pool.query(
      'SELECT COUNT(*) as totalWorkouts, COALESCE(SUM(duration_minutes), 0) as totalMinutes FROM workouts WHERE athlete_id = ?',
      [athleteId]
    );

    // Personal bests
    const [personalBests] = await pool.query(
      `SELECT e.name as exerciseName, s.max_weight_kg as maxWeightKg, s.personal_best_date as date
       FROM stats s JOIN exercises e ON s.exercise_id = e.id
       WHERE s.athlete_id = ? AND s.max_weight_kg > 0
       ORDER BY s.max_weight_kg DESC LIMIT 10`,
      [athleteId]
    );

    // Weekly average (last 30 days)
    const [weeklyData] = await pool.query(
      `SELECT COUNT(*) as count FROM workouts 
       WHERE athlete_id = ? AND date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`,
      [athleteId]
    );
    const weeklyAvgWorkouts = parseFloat((weeklyData[0].count / 4.33).toFixed(2));

    return res.status(200).json({
      totalWorkouts: totals[0].totalWorkouts,
      totalMinutes: totals[0].totalMinutes,
      personalBests,
      weeklyAvgWorkouts,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/stats/:athleteId/progress/:exerciseId
const getProgress = async (req, res, next) => {
  try {
    const athleteId = parseInt(req.params.athleteId);
    const exerciseId = parseInt(req.params.exerciseId);

    await checkAthleteAccess(req.user.id, req.user.role, athleteId);

    const [exerciseCheck] = await pool.query('SELECT name FROM exercises WHERE id = ?', [exerciseId]);
    if (exerciseCheck.length === 0) throw new AppError('Exercise not found.', 404);

    const [userCheck] = await pool.query('SELECT id FROM users WHERE id = ?', [athleteId]);
    if (userCheck.length === 0) throw new AppError('Athlete not found.', 404);

    const [progressData] = await pool.query(
      `SELECT 
        DATE(w.date) as date,
        MAX(el.weight_kg) as maxWeightKg,
        SUM(el.sets * el.reps * el.weight_kg) as totalVolume
       FROM exercise_logs el
       JOIN workouts w ON el.workout_id = w.id
       WHERE w.athlete_id = ? AND el.exercise_id = ?
         AND w.date >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
       GROUP BY DATE(w.date)
       ORDER BY date ASC`,
      [athleteId, exerciseId]
    );

    return res.status(200).json({
      exercise: exerciseCheck[0].name,
      data: progressData,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary, getProgress };
