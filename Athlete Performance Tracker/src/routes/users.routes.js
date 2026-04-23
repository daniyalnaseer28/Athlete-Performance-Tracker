const express = require('express');
const router = express.Router();
const { getUser, updateUser, deleteUser } = require('../controllers/users.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const { validate, updateUserSchema } = require('../middleware/validate.middleware');

router.get('/:id', authMiddleware, getUser);
router.put('/:id', authMiddleware, validate(updateUserSchema), updateUser);
router.delete('/:id', authMiddleware, deleteUser);

module.exports = router;
