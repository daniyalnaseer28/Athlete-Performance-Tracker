const { pool } = require('../config/db');
const { AppError } = require('../middleware/error.middleware');

// GET /api/users/:id
const getUser = async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id);
    const requesterId = req.user.id;
    const requesterRole = req.user.role;

    // Check permission: owner or assigned coach or admin
    if (requesterId !== targetId && requesterRole !== 'admin') {
      if (requesterRole === 'coach') {
        const [assignment] = await pool.query(
          'SELECT id FROM coach_athletes WHERE coach_id = ? AND athlete_id = ?',
          [requesterId, targetId]
        );
        if (assignment.length === 0) {
          throw new AppError('Access forbidden. You are not assigned to this athlete.', 403);
        }
      } else {
        throw new AppError('Access forbidden. You can only view your own profile.', 403);
      }
    }

    const [users] = await pool.query(
      'SELECT id, name, email, role, bio, profile_pic_url, created_at FROM users WHERE id = ?',
      [targetId]
    );

    if (users.length === 0) {
      throw new AppError('User not found.', 404);
    }

    return res.status(200).json(users[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/:id
const updateUser = async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id);
    const requesterId = req.user.id;

    if (requesterId !== targetId && req.user.role !== 'admin') {
      throw new AppError('Access forbidden. You can only update your own profile.', 403);
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [targetId]);
    if (existing.length === 0) {
      throw new AppError('User not found.', 404);
    }

    const { name, bio, profilePicUrl } = req.body;
    const updates = [];
    const values = [];

    if (name !== undefined) { updates.push('name = ?'); values.push(name.trim()); }
    if (bio !== undefined) { updates.push('bio = ?'); values.push(bio); }
    if (profilePicUrl !== undefined) { updates.push('profile_pic_url = ?'); values.push(profilePicUrl); }

    values.push(targetId);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);

    const [updated] = await pool.query(
      'SELECT id, name, email, role, bio, profile_pic_url, created_at FROM users WHERE id = ?',
      [targetId]
    );

    return res.status(200).json({ message: 'Profile updated', user: updated[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id);
    const requesterId = req.user.id;

    if (requesterId !== targetId && req.user.role !== 'admin') {
      throw new AppError('Access forbidden. You can only delete your own account.', 403);
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [targetId]);
    if (existing.length === 0) {
      throw new AppError('User not found.', 404);
    }

    await pool.query('DELETE FROM users WHERE id = ?', [targetId]);

    return res.status(200).json({ message: 'Account deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getUser, updateUser, deleteUser };
