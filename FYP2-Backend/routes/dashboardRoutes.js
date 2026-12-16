const express = require('express');
const { summary, trends } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/summary', summary);
router.get('/trends', trends);
module.exports = router;
