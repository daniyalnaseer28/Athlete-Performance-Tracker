const jwt = require("jsonwebtoken");
const db = require("../config/db");

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({
      status: "error",
      code: 401,
      message: "No token provided. Authorization denied.",
      details: null,
    });
  }

  if (db.isTokenBlacklisted(token)) {
    return res.status(401).json({
      status: "error",
      code: 401,
      message: "Token has been invalidated. Please login again.",
      details: null,
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({
      status: "error",
      code: 401,
      message: "Invalid or expired token.",
      details: null,
    });
  }
};

module.exports = authMiddleware;
