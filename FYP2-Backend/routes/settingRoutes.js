const express = require('express');
const { get, update } = require('../controllers/settingController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/', get);
router.put('/', update);
module.exports = router;
