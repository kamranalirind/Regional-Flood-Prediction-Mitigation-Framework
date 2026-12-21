const express = require('express');
const { list, update, clear, scan, exportCsv } = require('../controllers/alertController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/export', exportCsv);
router.post('/scan', authorize('admin', 'researcher'), scan);
router.delete('/', authorize('admin', 'researcher'), clear);
router.get('/', list);
router.patch('/:id', authorize('admin', 'researcher'), update);
module.exports = router;
