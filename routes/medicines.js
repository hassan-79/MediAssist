const express = require('express');
const router = express.Router();
const {
  getMedicines, getMedicine, createMedicine,
  updateMedicine, deleteMedicine, getStockAnalytics
} = require('../controllers/medicineController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// Public route
router.get('/', getMedicines);
router.get('/analytics/stock', auth, admin, getStockAnalytics);
router.get('/:id', getMedicine);

// Admin-only routes
router.post('/', auth, admin, createMedicine);
router.put('/:id', auth, admin, updateMedicine);
router.delete('/:id', auth, admin, deleteMedicine);

module.exports = router;
