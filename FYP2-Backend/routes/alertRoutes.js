const express = require('express');
const { list, update, scan, exportCsv, clear, remove } = require('../controllers/alertController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/export', exportCsv);
router.post('/scan', authorize('admin', 'researcher'), scan);
router.get('/', list);
router.delete('/', authorize('admin', 'researcher'), clear);
router.patch('/:id', authorize('admin', 'researcher'), update);
router.delete('/:id', authorize('admin', 'researcher'), remove);
module.exports = router;
