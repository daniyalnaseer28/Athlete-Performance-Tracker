const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        code: 401,
        message: 'No token provided. Authorization required.',
        details: null,
      });
    }

    const token = authHeader.split(' ')[1];

    // Check if token is blacklisted
    const [blacklisted] = await pool.query(
      'SELECT id FROM token_blacklist WHERE token = ?',
      [token]
    );

    if (blacklisted.length > 0) {
      return res.status(401).json({
        status: 'error',
        code: 401,
        message: 'Token has been invalidated. Please log in again.',
        details: null,
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        code: 401,
        message: 'Token expired. Please log in again.',
        details: null,
      });
    }
    return res.status(401).json({
      status: 'error',
      code: 401,
      message: 'Invalid token.',
      details: null,
    });
  }
};

const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        code: 403,
        message: `Access denied. Required role: ${roles.join(' or ')}`,
        details: null,
      });
    }
    next();
  };
};

module.exports = { authMiddleware, roleMiddleware };
