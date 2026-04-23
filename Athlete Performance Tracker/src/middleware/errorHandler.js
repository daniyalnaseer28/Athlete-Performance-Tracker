// Global error handler - registered last in Express middleware stack
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);
  console.error(err.stack);

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: "error",
    code: statusCode,
    message: err.message || "An unexpected server error occurred.",
    details: err.details || null,
  });
};

// 404 handler for unmatched routes
const notFoundHandler = (req, res) => {
  res.status(404).json({
    status: "error",
    code: 404,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
    details: null,
  });
};

module.exports = { errorHandler, notFoundHandler };
