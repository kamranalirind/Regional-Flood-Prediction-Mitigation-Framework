const express = require('express');
const { list, update, scan, exportCsv } = require('../controllers/alertController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/export', exportCsv);
router.post('/scan', authorize('admin', 'researcher'), scan);
router.get('/', list);
router.patch('/:id', authorize('admin', 'researcher'), update);
module.exports = router;
