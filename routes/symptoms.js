const express = require('express');
const router = express.Router();
const { checkSymptoms, getHistory, getAnalytics } = require('../controllers/symptomController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.post('/check', auth, checkSymptoms);
router.get('/history', auth, getHistory);
router.get('/analytics', auth, admin, getAnalytics);

module.exports = router;
