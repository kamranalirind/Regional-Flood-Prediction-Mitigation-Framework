const express = require('express');
const { listRegions, regionRisks } = require('../controllers/regionController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/', listRegions);
router.get('/risk', regionRisks);
module.exports = router;
