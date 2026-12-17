const express = require('express');
const { listRegions, regionRisks, regionIndicators } = require('../controllers/regionController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/', listRegions);
router.get('/risk', regionRisks);
router.get('/:id/indicators', regionIndicators);
module.exports = router;
