const Medicine = require('../models/Medicine');

// @desc    Get all medicines (with optional symptom query)
// @route   GET /api/medicines
exports.getMedicines = async (req, res) => {
  try {
    const { symptoms, category } = req.query;
    let query = {};

    if (symptoms) {
      const symptomList = symptoms.split(',').map(s => s.trim().toLowerCase());
      query.symptoms_treated = { $in: symptomList };
    }

    if (category) {
      query.category = category;
    }

    const medicines = await Medicine.find(query).sort({ name: 1 });
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single medicine
// @route   GET /api/medicines/:id
exports.getMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }
    res.json(medicine);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create a medicine (Admin)
// @route   POST /api/medicines
exports.createMedicine = async (req, res) => {
  try {
    const {
      name, category, symptoms_treated, minimum_age,
      requires_prescription, critical_condition_flag,
      stock_quantity, price, instructions
    } = req.body;

    const medicine = await Medicine.create({
      name,
      category,
      symptoms_treated: symptoms_treated.map(s => s.toLowerCase().trim()),
      minimum_age: minimum_age || 0,
      requires_prescription: requires_prescription || false,
      critical_condition_flag: critical_condition_flag || false,
      stock_quantity: stock_quantity || 0,
      price: price || 0,
      instructions: instructions || ''
    });

    res.status(201).json(medicine);
  } catch (error) {
    console.error('Create medicine error:', error);
    res.status(500).json({ message: 'Server error creating medicine' });
  }
};

// @desc    Update a medicine (Admin)
// @route   PUT /api/medicines/:id
exports.updateMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    // Normalize symptoms if provided
    if (req.body.symptoms_treated) {
      req.body.symptoms_treated = req.body.symptoms_treated.map(s => s.toLowerCase().trim());
    }

    const updated = await Medicine.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating medicine' });
  }
};

// @desc    Delete a medicine (Admin)
// @route   DELETE /api/medicines/:id
exports.deleteMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    await Medicine.findByIdAndDelete(req.params.id);
    res.json({ message: 'Medicine removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting medicine' });
  }
};

// @desc    Get analytics data (Admin)
// @route   GET /api/medicines/analytics/stock
exports.getStockAnalytics = async (req, res) => {
  try {
    const medicines = await Medicine.find().select('name stock_quantity category');
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
