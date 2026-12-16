const express = require('express');
const { listModels, train } = require('../controllers/modelController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/', listModels);
router.post('/train', authorize('admin'), train);
module.exports = router;
