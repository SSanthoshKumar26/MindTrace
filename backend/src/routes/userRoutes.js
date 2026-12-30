const express = require('express');
const controller = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { updateProfileSchema } = require('../validators/authValidators');

const router = express.Router();
router.use(authenticate);
router.get('/me', controller.getCurrentUser);
router.patch('/me', validateBody(updateProfileSchema), controller.updateProfile);

module.exports = router;
