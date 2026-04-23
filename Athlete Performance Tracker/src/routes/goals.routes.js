const express = require('express');
const router = express.Router();
const { createGoal, getGoals, achieveGoal } = require('../controllers/goals.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const { validate, createGoalSchema } = require('../middleware/validate.middleware');

router.post('/', authMiddleware, validate(createGoalSchema), createGoal);
router.get('/', authMiddleware, getGoals);
router.patch('/:id/achieve', authMiddleware, achieveGoal);

module.exports = router;
