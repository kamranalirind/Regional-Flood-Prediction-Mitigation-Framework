const express = require('express');
const { outlook } = require('../controllers/outlookController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/', outlook);
module.exports = router;
