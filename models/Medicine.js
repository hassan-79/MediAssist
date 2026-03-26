const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true
  },
  symptoms_treated: {
    type: [String],
    required: [true, 'At least one symptom must be specified'],
    validate: {
      validator: function(arr) { return arr.length > 0; },
      message: 'symptoms_treated must have at least one symptom'
    }
  },
  minimum_age: {
    type: Number,
    default: 0
  },
  requires_prescription: {
    type: Boolean,
    default: false
  },
  critical_condition_flag: {
    type: Boolean,
    default: false
  },
  stock_quantity: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  price: {
    type: Number,
    default: 0
  },
  instructions: {
    type: String,
    default: ''
  }
}, { timestamps: true });

module.exports = mongoose.model('Medicine', medicineSchema);
