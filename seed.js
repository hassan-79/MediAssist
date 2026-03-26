require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Medicine = require('./models/Medicine');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB for seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Medicine.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create admin user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    await User.create({
      name: 'Admin MediStore',
      email: 'admin@medistore.com',
      password: hashedPassword,
      role: 'admin',
      age: 35
    });
    console.log('👤 Admin user created: admin@medistore.com / admin123');

    // Create a test patient user
    const userPassword = await bcrypt.hash('user123', salt);
    await User.create({
      name: 'John Patient',
      email: 'john@example.com',
      password: userPassword,
      role: 'user',
      age: 30,
      chronic_conditions: []
    });
    console.log('👤 Test user created: john@example.com / user123');

    // Seed medicines
    const medicines = [
      {
        name: 'Paracetamol 500mg',
        category: 'Painkiller',
        symptoms_treated: ['fever', 'headache', 'body pain', 'cold', 'temperature', 'pain'],
        minimum_age: 5,
        requires_prescription: false,
        critical_condition_flag: false,
        stock_quantity: 150,
        price: 2.50,
        instructions: 'Take 1-2 tablets every 4-6 hours after food. Maximum 8 tablets per day.'
      },
      {
        name: 'Ibuprofen 400mg',
        category: 'Anti-inflammatory',
        symptoms_treated: ['pain', 'inflammation', 'headache', 'muscle pain', 'joint pain', 'toothache', 'fever'],
        minimum_age: 12,
        requires_prescription: false,
        critical_condition_flag: false,
        stock_quantity: 80,
        price: 3.00,
        instructions: 'Take 1 tablet every 6-8 hours with food. Do not exceed 3 tablets daily.'
      },
      {
        name: 'Amoxicillin 500mg',
        category: 'Antibiotic',
        symptoms_treated: ['infection', 'throat pain', 'sore throat', 'ear infection', 'cough', 'bronchitis'],
        minimum_age: 3,
        requires_prescription: true,
        critical_condition_flag: false,
        stock_quantity: 45,
        price: 8.50,
        instructions: 'Take 1 capsule every 8 hours for 5-7 days. Complete the full course.'
      },
      {
        name: 'Cetirizine 10mg',
        category: 'Antihistamine',
        symptoms_treated: ['allergy', 'sneezing', 'runny nose', 'itching', 'watery eyes', 'allergic reaction', 'rash'],
        minimum_age: 6,
        requires_prescription: false,
        critical_condition_flag: false,
        stock_quantity: 120,
        price: 1.50,
        instructions: 'Take 1 tablet once daily. May cause drowsiness.'
      },
      {
        name: 'Omeprazole 20mg',
        category: 'Antacid',
        symptoms_treated: ['acidity', 'heartburn', 'gastric', 'stomach pain', 'acid reflux', 'indigestion', 'nausea'],
        minimum_age: 18,
        requires_prescription: false,
        critical_condition_flag: false,
        stock_quantity: 60,
        price: 4.00,
        instructions: 'Take 1 capsule 30 minutes before breakfast on an empty stomach.'
      },
      {
        name: 'Salbutamol Inhaler',
        category: 'Bronchodilator',
        symptoms_treated: ['asthma', 'wheezing', 'shortness of breath', 'difficulty breathing', 'chest tightness'],
        minimum_age: 4,
        requires_prescription: true,
        critical_condition_flag: true,
        stock_quantity: 25,
        price: 12.00,
        instructions: 'Inhale 1-2 puffs as needed. For emergency breathing difficulty, seek immediate medical help.'
      },
      {
        name: 'Metformin 500mg',
        category: 'Anti-diabetic',
        symptoms_treated: ['diabetes', 'high blood sugar', 'sugar'],
        minimum_age: 18,
        requires_prescription: true,
        critical_condition_flag: false,
        stock_quantity: 90,
        price: 5.00,
        instructions: 'Take 1 tablet twice daily with meals. Monitor blood sugar regularly.'
      },
      {
        name: 'Amlodipine 5mg',
        category: 'Antihypertensive',
        symptoms_treated: ['high blood pressure', 'hypertension', 'chest pain', 'angina'],
        minimum_age: 18,
        requires_prescription: true,
        critical_condition_flag: true,
        stock_quantity: 8,
        price: 6.50,
        instructions: 'Take 1 tablet once daily. Do not stop suddenly without doctor consultation.'
      },
      {
        name: 'Dextromethorphan Syrup',
        category: 'Cough Suppressant',
        symptoms_treated: ['cough', 'dry cough', 'cold', 'throat irritation', 'sore throat'],
        minimum_age: 6,
        requires_prescription: false,
        critical_condition_flag: false,
        stock_quantity: 35,
        price: 4.50,
        instructions: 'Take 10ml every 6-8 hours. Shake well before use.'
      },
      {
        name: 'ORS Powder',
        category: 'Rehydration',
        symptoms_treated: ['dehydration', 'diarrhea', 'vomiting', 'loose motion', 'weakness'],
        minimum_age: 0,
        requires_prescription: false,
        critical_condition_flag: false,
        stock_quantity: 200,
        price: 0.50,
        instructions: 'Dissolve 1 sachet in 1 liter of clean drinking water. Sip frequently.'
      }
    ];

    await Medicine.insertMany(medicines);
    console.log(`💊 ${medicines.length} medicines seeded successfully`);

    console.log('\n✨ Database seeding complete!');
    console.log('─'.repeat(40));
    console.log('Admin Login:  admin@medistore.com / admin123');
    console.log('User  Login:  john@example.com / user123');
    console.log('─'.repeat(40));

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedData();
