const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.url}:`, err.message);

  // MySQL duplicate entry
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      status: 'error',
      code: 409,
      message: 'A record with this data already exists.',
      details: null,
    });
  }

  // MySQL foreign key constraint
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(404).json({
      status: 'error',
      code: 404,
      message: 'Referenced resource not found.',
      details: null,
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    status: 'error',
    code: statusCode,
    message: err.message || 'Internal server error. Please try again later.',
    details: err.details || null,
  });
};

const notFoundHandler = (req, res) => {
  return res.status(404).json({
    status: 'error',
    code: 404,
    message: `Route ${req.method} ${req.url} not found.`,
    details: null,
  });
};

// Custom error class
class AppError extends Error {
  constructor(message, statusCode, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = { errorHandler, notFoundHandler, AppError };
