const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  symptoms: {
    type: String,
    default: ''
  },
  duration: {
    type: String,
    default: ''
  },
  fever_status: {
    type: String,
    default: ''
  },
  preferred_date: {
    type: Date,
    required: [true, 'Preferred date is required']
  },
  preferred_time: {
    type: String,
    required: [true, 'Preferred time is required']
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled'],
    default: 'pending'
  },
  doctor_notes: {
    type: String,
    default: ''
  },
  prescription_file: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Appointment', appointmentSchema);
