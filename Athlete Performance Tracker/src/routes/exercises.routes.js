const express = require('express');
const router = express.Router();
const { getExercises } = require('../controllers/exercises.controller');

router.get('/', getExercises);

module.exports = router;
