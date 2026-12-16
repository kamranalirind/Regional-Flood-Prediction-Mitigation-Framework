const express = require('express');
const { body } = require('express-validator');
const { create, list, exportCsv } = require('../controllers/predictionController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

router.post(
  '/',
  authorize('admin', 'researcher'),
  [
    body('precipitation').isFloat({ min: 0, max: 2000 }).withMessage('precipitation 0 se 2000 mm ke beech hona chahiye'),
    body('temperature').isFloat({ min: -30, max: 60 }).withMessage('temperature -30 se 60 °C ke beech hona chahiye'),
    body('ndvi').isFloat({ min: -1, max: 1 }).withMessage('ndvi -1 se 1 ke beech hona chahiye'),
    body('ndsi').isFloat({ min: -1, max: 1 }).withMessage('ndsi -1 se 1 ke beech hona chahiye'),
    body('regionId').optional({ values: 'falsy' }).isMongoId().withMessage('regionId galat hai'),
  ],
  validate,
  create
);

router.get('/export', exportCsv);
router.get('/', list);
module.exports = router;
