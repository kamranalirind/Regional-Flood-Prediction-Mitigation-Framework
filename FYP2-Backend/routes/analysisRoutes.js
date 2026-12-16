const express = require('express');
const { analysis } = require('../controllers/analysisController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/', analysis);
module.exports = router;
