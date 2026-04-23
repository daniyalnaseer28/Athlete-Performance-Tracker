const { pool } = require('../config/db');
const { AppError } = require('../middleware/error.middleware');

// POST /api/coach/assign
const assignAthlete = async (req, res, next) => {
  try {
    const coachId = req.user.id;
    const { athleteId } = req.body;

    // Verify athlete exists and has athlete role
    const [athletes] = await pool.query(
      'SELECT id FROM users WHERE id = ? AND role = "athlete"',
      [athleteId]
    );
    if (athletes.length === 0) {
      throw new AppError('Athlete not found or user is not an athlete.', 404);
    }

    // Check if already assigned
    const [existing] = await pool.query(
      'SELECT id FROM coach_athletes WHERE coach_id = ? AND athlete_id = ?',
      [coachId, athleteId]
    );
    if (existing.length > 0) {
      throw new AppError('This athlete is already assigned to you.', 409);
    }

    await pool.query(
      'INSERT INTO coach_athletes (coach_id, athlete_id) VALUES (?, ?)',
      [coachId, athleteId]
    );

    return res.status(201).json({
      message: 'Assignment created successfully.',
      coachId,
      athleteId,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/coach/athletes
const getAthletes = async (req, res, next) => {
  try {
    const coachId = req.user.id;

    const [athletes] = await pool.query(
      `SELECT u.id, u.name, u.email, u.bio, ca.assigned_at
       FROM coach_athletes ca
       JOIN users u ON ca.athlete_id = u.id
       WHERE ca.coach_id = ?
       ORDER BY ca.assigned_at DESC`,
      [coachId]
    );

    return res.status(200).json({ data: athletes });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/coach/athletes/:athleteId (unassign)
const unassignAthlete = async (req, res, next) => {
  try {
    const coachId = req.user.id;
    const athleteId = parseInt(req.params.athleteId);

    const [existing] = await pool.query(
      'SELECT id FROM coach_athletes WHERE coach_id = ? AND athlete_id = ?',
      [coachId, athleteId]
    );
    if (existing.length === 0) {
      throw new AppError('Assignment not found.', 404);
    }

    await pool.query(
      'DELETE FROM coach_athletes WHERE coach_id = ? AND athlete_id = ?',
      [coachId, athleteId]
    );

    return res.status(200).json({ message: 'Athlete unassigned successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { assignAthlete, getAthletes, unassignAthlete };
