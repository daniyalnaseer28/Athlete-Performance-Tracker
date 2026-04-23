const { validationResult } = require("express-validator");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = {};
    errors.array().forEach((err) => {
      details[err.path] = err.msg;
    });
    return res.status(400).json({
      status: "error",
      code: 400,
      message: "Validation failed. Please check the provided data.",
      details,
    });
  }
  next();
};

module.exports = validate;
