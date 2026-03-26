// ═══════════════════════════════════════════
// MediAssist - User Dashboard Logic
// ═══════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Auth check
  if (!api.isLoggedIn()) {
    window.location.href = '/';
    return;
  }

  const user = api.getUser();
  if (user.role === 'admin') {
    window.location.href = '/admin';
    return;
  }

  initDashboard(user);
});

async function initDashboard(user) {
  // Set user info in navbar
  document.getElementById('user-name').textContent = user.name;
  document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();

  // Init chatbot
  const chatbot = new MediChatbot();
  chatbot.init();

  // Tab switching
  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // Load data
  loadHistory();
  loadAppointments();

  // Symptom form submission
  const symptomForm = document.getElementById('symptom-form');
  symptomForm.addEventListener('submit', handleSymptomCheck);

  // Appointment modal
  document.getElementById('close-appointment-modal').addEventListener('click', closeAppointmentModal);
  document.getElementById('appointment-form').addEventListener('submit', handleBookAppointment);

  // Book appointment button
  document.getElementById('btn-book-appointment').addEventListener('click', () => openAppointmentModal());
  document.getElementById('critical-book-btn').addEventListener('click', () => openAppointmentModal());

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    api.clearAuth();
    window.location.href = '/';
  });

  // Prescription upload
  const prescUpload = document.getElementById('prescription-upload');
  const prescInput = document.getElementById('prescription-input');
  if (prescUpload && prescInput) {
    prescUpload.addEventListener('click', () => prescInput.click());
    prescInput.addEventListener('change', handlePrescriptionUpload);
  }
}

// ── Symptom Checker ──
async function handleSymptomCheck(e) {
  e.preventDefault();

  const symptoms = document.getElementById('symptom-input').value.trim();
  if (!symptoms) {
    toast.warning('Please describe your symptoms');
    return;
  }

  const btn = document.getElementById('btn-check-symptoms');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner spinner-inline"></div> Analyzing...';

  try {
    const data = await api.checkSymptoms({
      symptoms,
      duration: document.getElementById('symptom-duration').value,
      fever_status: document.getElementById('symptom-fever').value,
      chronic_conditions: getCheckedChronicConditions(),
      age_group: document.getElementById('symptom-age').value
    });

    displayResults(data);
    loadHistory(); // Refresh history
    toast.success('Analysis complete!');
  } catch (error) {
    toast.error(error.message || 'Failed to analyze symptoms');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-search"></i> Check Symptoms';
  }
}

function getCheckedChronicConditions() {
  const checked = [];
  document.querySelectorAll('#symptom-form input[name="chronic"]:checked').forEach(cb => {
    checked.push(cb.value);
  });
  return checked;
}

function displayResults(data) {
  const resultsDiv = document.getElementById('results-container');
  const criticalAlert = document.getElementById('critical-alert');

  // Handle critical condition
  if (data.is_critical) {
    criticalAlert.classList.add('show');
    document.getElementById('critical-contact').textContent = data.store_contact || 'Contact your nearest hospital';
    document.getElementById('critical-keywords').textContent =
      data.critical_keywords.length > 0
        ? `Detected: ${data.critical_keywords.join(', ')}`
        : 'Critical condition detected based on symptoms.';
  } else {
    criticalAlert.classList.remove('show');
  }

  // Display medicine suggestions
  if (data.suggestions && data.suggestions.length > 0) {
    resultsDiv.innerHTML = data.suggestions.map(med => `
      <div class="medicine-card">
        <div class="medicine-header">
          <div class="medicine-name">${med.name}</div>
          <span class="medicine-category">${med.category}</span>
        </div>
        <div class="medicine-instructions">${med.instructions || 'No specific instructions provided.'}</div>
        <div class="medicine-tags">
          ${med.matchedSymptoms.map(s => `<span class="tag tag-symptom">${s}</span>`).join('')}
        </div>
        <div class="medicine-footer">
          <div>
            <span class="medicine-price">$${med.price?.toFixed(2) || '0.00'}</span>
            ${med.requires_prescription ? '<span class="badge badge-prescription" style="margin-left:8px"><i class="fas fa-file-prescription"></i> Prescription Required</span>' : ''}
            ${med.low_stock ? '<span class="badge badge-low-stock" style="margin-left:8px"><i class="fas fa-exclamation-triangle"></i> Low Stock - Visit soon!</span>' : ''}
          </div>
          <span class="badge ${med.stock_quantity > 10 ? 'badge-in-stock' : 'badge-low-stock'}">
            Stock: ${med.stock_quantity}
          </span>
        </div>
      </div>
    `).join('');
  } else {
    resultsDiv.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-capsules"></i>
        <h3>No matches found</h3>
        <p>We couldn't find medicines matching your symptoms. Please consult a doctor for proper diagnosis.</p>
      </div>
    `;
  }

  // Scroll to results
  resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Consultation History ──
async function loadHistory() {
  try {
    const history = await api.getHistory();
    const container = document.getElementById('history-container');

    if (history.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-history"></i>
          <h3>No history yet</h3>
          <p>Your consultation history will appear here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = history.map(item => `
      <div class="history-item">
        <div class="history-meta">
          <span class="history-date">
            <i class="fas fa-calendar"></i> ${new Date(item.createdAt).toLocaleDateString('en-US', {
              year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            })}
          </span>
          ${item.is_critical ? '<span class="badge badge-low-stock"><i class="fas fa-exclamation-circle"></i> Critical</span>' : ''}
        </div>
        <div class="history-symptoms">${item.symptoms_input}</div>
        ${item.suggested_medicines.length > 0 ? `
          <div class="medicine-tags" style="margin-top:8px">
            ${item.suggested_medicines.map(m => `<span class="tag tag-symptom">${m.name}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `).join('');
  } catch (error) {
    console.error('Failed to load history:', error);
  }
}

// ── Appointments ──
async function loadAppointments() {
  try {
    const appointments = await api.getAppointments();
    const container = document.getElementById('appointments-container');

    if (appointments.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-calendar-check"></i>
          <h3>No appointments</h3>
          <p>Your booked appointments will appear here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = appointments.map(appt => `
      <div class="appointment-card">
        <div class="appointment-header">
          <span class="appointment-patient">
            <i class="fas fa-calendar-alt" style="color:var(--primary)"></i>
            ${new Date(appt.preferred_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
          <span class="badge badge-status badge-${appt.status}">${appt.status}</span>
        </div>
        <div class="appointment-details">
          <div class="appointment-detail"><strong>Time:</strong> ${appt.preferred_time}</div>
          <div class="appointment-detail"><strong>Symptoms:</strong> ${appt.symptoms || 'N/A'}</div>
          ${appt.doctor_notes ? `<div class="appointment-detail" style="grid-column:1/-1"><strong>Doctor's Notes:</strong> ${appt.doctor_notes}</div>` : ''}
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Failed to load appointments:', error);
  }
}

let currentSymptoms = '';

function openAppointmentModal(symptoms = '') {
  document.getElementById('appointment-modal').classList.add('show');
  const symptomsField = document.getElementById('appt-symptoms');

  // Auto-fill symptoms from the symptom checker
  const checkerInput = document.getElementById('symptom-input');
  if (symptoms) {
    symptomsField.value = symptoms;
  } else if (checkerInput && checkerInput.value) {
    symptomsField.value = checkerInput.value;
  }

  // Set min date to today
  const dateInput = document.getElementById('appt-date');
  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
  dateInput.value = today;
}

function closeAppointmentModal() {
  document.getElementById('appointment-modal').classList.remove('show');
}

async function handleBookAppointment(e) {
  e.preventDefault();

  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner spinner-inline"></div> Booking...';

  try {
    const data = {
      symptoms: document.getElementById('appt-symptoms').value,
      duration: document.getElementById('symptom-duration')?.value || '',
      fever_status: document.getElementById('symptom-fever')?.value || '',
      preferred_date: document.getElementById('appt-date').value,
      preferred_time: document.getElementById('appt-time').value
    };

    await api.createAppointment(data);
    toast.success('Appointment booked successfully! You will receive a confirmation notification.');
    closeAppointmentModal();
    loadAppointments();
  } catch (error) {
    toast.error(error.message || 'Failed to book appointment');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-check"></i> Confirm Appointment';
  }
}

// ── Prescription Upload ──
async function handlePrescriptionUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (file.type !== 'application/pdf') {
    toast.error('Only PDF files are allowed');
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    toast.error('File size must be less than 5MB');
    return;
  }

  const formData = new FormData();
  formData.append('prescription', file);

  try {
    const result = await api.uploadFile('/appointments/upload-prescription', formData);
    toast.success('Prescription uploaded successfully!');

    // Show file name
    const nameSpan = document.querySelector('.file-name');
    if (nameSpan) nameSpan.textContent = file.name;

    // Store the filename for the appointment
    window._prescriptionFile = result.filename;
  } catch (error) {
    toast.error('Failed to upload prescription');
  }
}
