const Joi = require('joi');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });

    if (error) {
      const details = {};
      error.details.forEach((d) => {
        const key = d.path.join('.');
        details[key] = d.message.replace(/['"]/g, '');
      });

      return res.status(400).json({
        status: 'error',
        code: 400,
        message: 'Validation failed. Please check the provided data.',
        details,
      });
    }

    next();
  };
};

// Auth schemas
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required().trim(),
  email: Joi.string().email().required().lowercase().trim(),
  password: Joi.string().min(8).max(100).required()
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .message('password must have at least 1 uppercase, 1 lowercase, and 1 number'),
  role: Joi.string().valid('athlete', 'coach').required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().lowercase().trim(),
  password: Joi.string().required(),
});

// User schemas
const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(100).trim(),
  bio: Joi.string().max(500).trim().allow(''),
  profilePicUrl: Joi.string().uri().allow(''),
}).min(1).message('At least one field must be provided to update');

// Workout schemas
const createWorkoutSchema = Joi.object({
  title: Joi.string().min(2).max(200).required().trim(),
  date: Joi.string().isoDate().required(),
  durationMinutes: Joi.number().integer().min(1).max(1440).required(),
  notes: Joi.string().max(1000).trim().allow(''),
});

const updateWorkoutSchema = Joi.object({
  title: Joi.string().min(2).max(200).trim(),
  durationMinutes: Joi.number().integer().min(1).max(1440),
  notes: Joi.string().max(1000).trim().allow(''),
}).min(1).message('At least one field must be provided to update');

// Exercise log schema
const exerciseLogSchema = Joi.object({
  exerciseId: Joi.number().integer().positive().required(),
  sets: Joi.number().integer().min(1).required(),
  reps: Joi.number().integer().min(1).required(),
  weightKg: Joi.number().min(0).default(0),
  durationSecs: Joi.number().integer().min(0).default(0),
});

// Goal schemas
const createGoalSchema = Joi.object({
  exerciseId: Joi.number().integer().positive(),
  description: Joi.string().min(5).max(500).required().trim(),
  targetValue: Joi.number().positive().required(),
  unit: Joi.string().valid('kg', 'mins', 'reps').required(),
  deadline: Joi.string().isoDate().required(),
});

// Coach assign schema
const assignAthleteSchema = Joi.object({
  athleteId: Joi.number().integer().positive().required(),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  updateUserSchema,
  createWorkoutSchema,
  updateWorkoutSchema,
  exerciseLogSchema,
  createGoalSchema,
  assignAthleteSchema,
};
