const express = require('express');
const router = express.Router();
const { getSummary, getProgress } = require('../controllers/stats.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

router.get('/:athleteId/summary', authMiddleware, getSummary);
router.get('/:athleteId/progress/:exerciseId', authMiddleware, getProgress);

module.exports = router;
