const express = require('express');
const router = express.Router();
const { assignAthlete, getAthletes, unassignAthlete } = require('../controllers/coach.controller');
const { authMiddleware, roleMiddleware } = require('../middleware/auth.middleware');
const { validate, assignAthleteSchema } = require('../middleware/validate.middleware');

router.post('/assign', authMiddleware, roleMiddleware('coach'), validate(assignAthleteSchema), assignAthlete);
router.get('/athletes', authMiddleware, roleMiddleware('coach'), getAthletes);
router.delete('/athletes/:athleteId', authMiddleware, roleMiddleware('coach'), unassignAthlete);

module.exports = router;
