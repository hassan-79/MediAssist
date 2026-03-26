const Appointment = require('../models/Appointment');
const nodemailer = require('nodemailer');

// Create a test transporter (simulated email)
const createTransporter = () => {
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
      user: 'test@ethereal.email',
      pass: 'testpassword'
    }
  });
};

// Simulate sending email notification
const sendNotification = async (to, subject, html) => {
  try {
    console.log('📧 EMAIL NOTIFICATION (Simulated)');
    console.log(`   To: ${to}`);
    console.log(`   Subject: ${subject}`);
    console.log(`   Body: ${html.replace(/<[^>]*>/g, '').substring(0, 100)}...`);
    console.log('─'.repeat(50));
    return true;
  } catch (error) {
    console.error('Email error:', error);
    return false;
  }
};

// @desc    Create appointment
// @route   POST /api/appointments
exports.createAppointment = async (req, res) => {
  try {
    const { symptoms, duration, fever_status, preferred_date, preferred_time, prescription_file } = req.body;

    const appointment = await Appointment.create({
      userId: req.user._id,
      symptoms: symptoms || '',
      duration: duration || '',
      fever_status: fever_status || '',
      preferred_date,
      preferred_time,
      prescription_file: prescription_file || ''
    });

    // Send email notification
    await sendNotification(
      req.user.email,
      'MediAssist - Appointment Booked Successfully',
      `<h2>Appointment Confirmation</h2>
       <p>Dear ${req.user.name},</p>
       <p>Your appointment has been booked successfully.</p>
       <p><strong>Date:</strong> ${preferred_date}</p>
       <p><strong>Time:</strong> ${preferred_time}</p>
       <p><strong>Status:</strong> Pending</p>
       <p>We will notify you once the doctor confirms your appointment.</p>
       <p>- MediAssist Team</p>`
    );

    const populated = await Appointment.findById(appointment._id).populate('userId', 'name email age');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ message: 'Server error creating appointment' });
  }
};

// @desc    Get appointments (user: own, admin: all)
// @route   GET /api/appointments
exports.getAppointments = async (req, res) => {
  try {
    let query = {};

    // If not admin, only show user's own appointments
    if (req.user.role !== 'admin') {
      query.userId = req.user._id;
    }

    const appointments = await Appointment.find(query)
      .populate('userId', 'name email age chronic_conditions')
      .sort({ createdAt: -1 });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update appointment status (Admin)
// @route   PUT /api/appointments/:id/status
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status, doctor_notes } = req.body;

    const appointment = await Appointment.findById(req.params.id).populate('userId', 'name email');
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    appointment.status = status || appointment.status;
    appointment.doctor_notes = doctor_notes || appointment.doctor_notes;
    await appointment.save();

    // Send notification on status change
    if (status === 'confirmed') {
      await sendNotification(
        appointment.userId.email,
        'MediAssist - Appointment Confirmed',
        `<h2>Appointment Confirmed!</h2>
         <p>Dear ${appointment.userId.name},</p>
         <p>Your appointment on <strong>${new Date(appointment.preferred_date).toLocaleDateString()}</strong> at <strong>${appointment.preferred_time}</strong> has been confirmed.</p>
         ${doctor_notes ? `<p><strong>Doctor's Notes:</strong> ${doctor_notes}</p>` : ''}
         <p>- MediAssist Team</p>`
      );
    }

    const updated = await Appointment.findById(req.params.id).populate('userId', 'name email age chronic_conditions');
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating appointment' });
  }
};

// @desc    Get appointment analytics (Admin)
// @route   GET /api/appointments/analytics
exports.getAppointmentAnalytics = async (req, res) => {
  try {
    const appointments = await Appointment.find().sort({ createdAt: -1 });

    // Appointments per day (last 7 days)
    const now = new Date();
    const dailyCounts = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));

      const count = appointments.filter(a => {
        const created = new Date(a.createdAt);
        return created >= dayStart && created <= dayEnd;
      }).length;

      dailyCounts.push({
        date: dayStart.toISOString().split('T')[0],
        count
      });
    }

    // Status breakdown
    const statusCounts = {
      pending: appointments.filter(a => a.status === 'pending').length,
      confirmed: appointments.filter(a => a.status === 'confirmed').length,
      completed: appointments.filter(a => a.status === 'completed').length,
      cancelled: appointments.filter(a => a.status === 'cancelled').length
    };

    res.json({
      daily_appointments: dailyCounts,
      status_breakdown: statusCounts,
      total: appointments.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
