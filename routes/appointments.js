const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  createAppointment, getAppointments,
  updateAppointmentStatus, getAppointmentAnalytics
} = require('../controllers/appointmentController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// Multer config for PDF prescription uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'prescription-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

// Upload prescription endpoint
router.post('/upload-prescription', auth, upload.single('prescription'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    res.json({
      message: 'Prescription uploaded successfully',
      filename: req.file.filename,
      path: `/uploads/${req.file.filename}`
    });
  } catch (error) {
    res.status(500).json({ message: 'Error uploading file' });
  }
});

router.post('/', auth, createAppointment);
router.get('/', auth, getAppointments);
router.get('/analytics', auth, admin, getAppointmentAnalytics);
router.put('/:id/status', auth, admin, updateAppointmentStatus);

module.exports = router;
