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
    body('precipitation').isFloat({ min: 0, max: 2000 }).withMessage('precipitation must be between 0 and 2000 mm'),
    body('temperature').isFloat({ min: -30, max: 60 }).withMessage('temperature must be between -30 and 60 °C'),
    body('ndvi').isFloat({ min: -1, max: 1 }).withMessage('ndvi must be between -1 and 1'),
    body('ndsi').isFloat({ min: -1, max: 1 }).withMessage('ndsi must be between -1 and 1'),
    body('regionId').optional({ values: 'falsy' }).isMongoId().withMessage('regionId is invalid'),
  ],
  validate,
  create
);

router.get('/export', exportCsv);
router.get('/', list);
module.exports = router;
