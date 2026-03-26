const Medicine = require('../models/Medicine');
const Consultation = require('../models/Consultation');

// Critical keywords that should trigger emergency alert
const CRITICAL_KEYWORDS = [
  'chest pain', 'difficulty breathing', 'shortness of breath',
  'severe head injury', 'head injury', 'unconscious', 'seizure',
  'severe bleeding', 'heavy bleeding', 'heart attack', 'stroke',
  'fainting', 'paralysis', 'severe allergic reaction', 'anaphylaxis',
  'poisoning', 'overdose', 'severe burn', 'choking',
  'suicidal', 'self harm', 'blood in urine', 'blood in stool',
  'severe chest tightness', 'high fever unresponsive', 'convulsions'
];

// Map age group strings to numeric ranges
function getAgeFromGroup(ageGroup) {
  switch (ageGroup) {
    case 'child': return 8;
    case 'adult': return 30;
    case 'senior': return 65;
    default: return 30;
  }
}

// @desc    Check symptoms and return medicine suggestions
// @route   POST /api/symptoms/check
exports.checkSymptoms = async (req, res) => {
  try {
    const { symptoms, duration, fever_status, chronic_conditions, age_group } = req.body;

    if (!symptoms || symptoms.trim().length === 0) {
      return res.status(400).json({ message: 'Please describe your symptoms' });
    }

    const inputText = symptoms.toLowerCase().trim();

    // ──────────────────────────────────
    // 1. Check for critical conditions
    // ──────────────────────────────────
    let isCritical = false;
    let matchedCriticalKeywords = [];

    for (const keyword of CRITICAL_KEYWORDS) {
      if (inputText.includes(keyword)) {
        isCritical = true;
        matchedCriticalKeywords.push(keyword);
      }
    }

    // ──────────────────────────────────
    // 2. Parse symptom keywords
    // ──────────────────────────────────
    // Split by commas, "and", spaces, and common separators
    const rawKeywords = inputText
      .replace(/[,;.]/g, ' ')
      .replace(/\band\b/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2); // Remove very short words

    // Also try multi-word symptom matching
    const symptomPhrases = inputText.split(/[,;]+/).map(s => s.trim()).filter(s => s.length > 0);

    // Combine single words and phrases for matching
    const allSearchTerms = [...new Set([...rawKeywords, ...symptomPhrases])];

    // ──────────────────────────────────
    // 3. Query medicines from database
    // ──────────────────────────────────
    const numericAge = getAgeFromGroup(age_group);

    // Find medicines where any symptom_treated matches any search term
    const allMedicines = await Medicine.find({
      stock_quantity: { $gt: 0 },
      minimum_age: { $lte: numericAge }
    });

    // ──────────────────────────────────
    // 4. Score and rank medicines
    // ──────────────────────────────────
    const scoredMedicines = allMedicines.map(med => {
      let matchCount = 0;
      const matchedSymptoms = [];

      for (const treatedSymptom of med.symptoms_treated) {
        const treatedLower = treatedSymptom.toLowerCase();
        for (const term of allSearchTerms) {
          if (treatedLower.includes(term) || term.includes(treatedLower)) {
            matchCount++;
            matchedSymptoms.push(treatedSymptom);
            break; // Count each treated symptom only once
          }
        }
      }

      return {
        medicine: med,
        matchCount,
        matchedSymptoms: [...new Set(matchedSymptoms)]
      };
    });

    // Filter out medicines with no matches
    let matchedMedicines = scoredMedicines
      .filter(item => item.matchCount > 0)
      .sort((a, b) => b.matchCount - a.matchCount);

    // If any matched medicine has critical_condition_flag, mark as critical
    if (matchedMedicines.some(item => item.medicine.critical_condition_flag)) {
      isCritical = true;
    }

    // ──────────────────────────────────
    // 5. Apply fever-based boosting
    // ──────────────────────────────────
    if (fever_status === 'high' || fever_status === 'very_high') {
      matchedMedicines = matchedMedicines.map(item => {
        const hasFeverTreatment = item.medicine.symptoms_treated.some(s =>
          ['fever', 'high fever', 'temperature'].includes(s.toLowerCase())
        );
        return {
          ...item,
          matchCount: hasFeverTreatment ? item.matchCount + 2 : item.matchCount
        };
      });
      matchedMedicines.sort((a, b) => b.matchCount - a.matchCount);
    }

    // ──────────────────────────────────
    // 6. Prepare response (top 3)
    // ──────────────────────────────────
    const suggestions = matchedMedicines.slice(0, 3).map(item => ({
      _id: item.medicine._id,
      name: item.medicine.name,
      category: item.medicine.category,
      instructions: item.medicine.instructions,
      requires_prescription: item.medicine.requires_prescription,
      stock_quantity: item.medicine.stock_quantity,
      price: item.medicine.price,
      matchedSymptoms: item.matchedSymptoms,
      matchCount: item.matchCount,
      critical_condition_flag: item.medicine.critical_condition_flag,
      low_stock: item.medicine.stock_quantity < 10
    }));

    // ──────────────────────────────────
    // 7. Save consultation history
    // ──────────────────────────────────
    if (req.user) {
      await Consultation.create({
        userId: req.user._id,
        symptoms_input: symptoms,
        suggested_medicines: suggestions,
        is_critical: isCritical
      });
    }

    // ──────────────────────────────────
    // 8. Build response
    // ──────────────────────────────────
    const response = {
      is_critical: isCritical,
      critical_keywords: matchedCriticalKeywords,
      suggestions,
      message: isCritical
        ? '⚠️ This condition appears critical. Do not self-medicate. Please consult a doctor immediately.'
        : suggestions.length > 0
          ? `Found ${suggestions.length} medicine(s) matching your symptoms.`
          : 'No matching medicines found. Please consult a doctor for proper diagnosis.',
      store_contact: isCritical ? '+1-800-MEDIASSIST (800-633-4277)' : null
    };

    res.json(response);
  } catch (error) {
    console.error('Symptom check error:', error);
    res.status(500).json({ message: 'Server error during symptom analysis' });
  }
};

// @desc    Get consultation history for current user
// @route   GET /api/symptoms/history
exports.getHistory = async (req, res) => {
  try {
    const consultations = await Consultation.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(consultations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get analytics - most requested medicines (Admin)
// @route   GET /api/symptoms/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const consultations = await Consultation.find()
      .sort({ createdAt: -1 })
      .limit(100);

    // Count medicine requests
    const medicineCounts = {};
    consultations.forEach(c => {
      c.suggested_medicines.forEach(med => {
        const name = med.name || 'Unknown';
        medicineCounts[name] = (medicineCounts[name] || 0) + 1;
      });
    });

    // Sort by count
    const sortedMedicines = Object.entries(medicineCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));

    // Consultations per day (last 7 days)
    const now = new Date();
    const dailyCounts = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));

      const count = consultations.filter(c => {
        const created = new Date(c.createdAt);
        return created >= dayStart && created <= dayEnd;
      }).length;

      dailyCounts.push({
        date: dayStart.toISOString().split('T')[0],
        count
      });
    }

    res.json({
      top_medicines: sortedMedicines,
      daily_consultations: dailyCounts,
      total_consultations: consultations.length,
      critical_cases: consultations.filter(c => c.is_critical).length
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
