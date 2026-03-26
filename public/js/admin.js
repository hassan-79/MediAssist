// ═══════════════════════════════════════════
// MediAssist - Admin Dashboard Logic
// ═══════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  if (!api.isLoggedIn() || !api.isAdmin()) {
    window.location.href = '/';
    return;
  }

  const user = api.getUser();
  initAdminDashboard(user);
});

async function initAdminDashboard(user) {
  document.getElementById('admin-name').textContent = user.name;
  document.getElementById('admin-avatar').textContent = user.name.charAt(0).toUpperCase();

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

  // Load all data
  await Promise.all([
    loadInventory(),
    loadAdminAppointments(),
    loadAnalytics()
  ]);

  // Medicine form
  document.getElementById('medicine-form').addEventListener('submit', handleMedicineSubmit);
  document.getElementById('close-medicine-modal').addEventListener('click', closeMedicineModal);
  document.getElementById('btn-add-medicine').addEventListener('click', () => openMedicineModal());

  // Search Inventory
  const searchInput = document.getElementById('inventory-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase();
      if (!window.allMedicines) return;
      
      const filtered = window.allMedicines.filter(m => 
        m.name.toLowerCase().includes(term) || 
        m.category.toLowerCase().includes(term) ||
        m.symptoms_treated.some(s => s.toLowerCase().includes(term))
      );
      renderInventoryTable(filtered, window.allMedicines);
    });
  }

  // Logout
  document.getElementById('btn-admin-logout').addEventListener('click', () => {
    api.clearAuth();
    window.location.href = '/';
  });
}

// ── Inventory Management ──
let editingMedicineId = null;

async function loadInventory() {
  try {
    const medicines = await api.getMedicines();
    window.allMedicines = medicines;
    renderInventoryTable(medicines, medicines);
  } catch (error) {
    toast.error('Failed to load inventory');
  }
}

function renderInventoryTable(medicinesToRender, allMedicinesRaw) {
    const container = document.getElementById('inventory-table-body');
    const totalMeds = document.getElementById('stat-total-medicines');
    const lowStock = document.getElementById('stat-low-stock');

    // Stats reflect overall inventory, not just search results
    const baseMeds = allMedicinesRaw || medicinesToRender;
    if (totalMeds) totalMeds.textContent = baseMeds.length;
    if (lowStock) lowStock.textContent = baseMeds.filter(m => m.stock_quantity < 10).length;

    if (medicinesToRender.length === 0) {
      container.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted)">No medicines found</td></tr>`;
      return;
    }

    container.innerHTML = medicinesToRender.map(med => `
      <tr>
        <td style="font-weight:600;color:var(--text-primary)">${med.name}</td>
        <td><span class="medicine-category">${med.category}</span></td>
        <td>${med.symptoms_treated.join(', ')}</td>
        <td>
          <span class="badge ${med.stock_quantity < 10 ? 'badge-low-stock' : 'badge-in-stock'}">
            ${med.stock_quantity}
          </span>
        </td>
        <td>$${med.price?.toFixed(2) || '0.00'}</td>
        <td>
          ${med.requires_prescription ? '<span class="badge badge-prescription">Rx</span>' : '-'}
          ${med.critical_condition_flag ? '<span class="badge badge-low-stock" style="margin-left:4px">Critical</span>' : ''}
        </td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn btn-outline btn-sm" onclick="editMedicine('${med._id}')" title="Edit">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-danger btn-sm" onclick="deleteMedicine('${med._id}', '${med.name}')" title="Delete">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
}

function openMedicineModal(medicine = null) {
  const modal = document.getElementById('medicine-modal');
  const title = document.getElementById('medicine-modal-title');
  const form = document.getElementById('medicine-form');

  if (medicine) {
    editingMedicineId = medicine._id;
    title.textContent = 'Edit Medicine';
    document.getElementById('med-name').value = medicine.name;
    document.getElementById('med-category').value = medicine.category;
    document.getElementById('med-symptoms').value = medicine.symptoms_treated.join(', ');
    document.getElementById('med-min-age').value = medicine.minimum_age;
    document.getElementById('med-stock').value = medicine.stock_quantity;
    document.getElementById('med-price').value = medicine.price;
    document.getElementById('med-instructions').value = medicine.instructions;
    document.getElementById('med-prescription').checked = medicine.requires_prescription;
    document.getElementById('med-critical').checked = medicine.critical_condition_flag;
  } else {
    editingMedicineId = null;
    title.textContent = 'Add New Medicine';
    form.reset();
  }

  modal.classList.add('show');
}

function closeMedicineModal() {
  document.getElementById('medicine-modal').classList.remove('show');
  editingMedicineId = null;
}

async function editMedicine(id) {
  try {
    const medicines = await api.getMedicines();
    const medicine = medicines.find(m => m._id === id);
    if (medicine) openMedicineModal(medicine);
  } catch (error) {
    toast.error('Failed to load medicine details');
  }
}

async function deleteMedicine(id, name) {
  if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

  try {
    await api.deleteMedicine(id);
    toast.success(`${name} deleted successfully`);
    loadInventory();
    loadAnalytics();
  } catch (error) {
    toast.error('Failed to delete medicine');
  }
}

async function handleMedicineSubmit(e) {
  e.preventDefault();

  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner spinner-inline"></div> Saving...';

  const data = {
    name: document.getElementById('med-name').value.trim(),
    category: document.getElementById('med-category').value.trim(),
    symptoms_treated: document.getElementById('med-symptoms').value.split(',').map(s => s.trim()).filter(s => s),
    minimum_age: parseInt(document.getElementById('med-min-age').value) || 0,
    stock_quantity: parseInt(document.getElementById('med-stock').value) || 0,
    price: parseFloat(document.getElementById('med-price').value) || 0,
    instructions: document.getElementById('med-instructions').value.trim(),
    requires_prescription: document.getElementById('med-prescription').checked,
    critical_condition_flag: document.getElementById('med-critical').checked
  };

  try {
    if (editingMedicineId) {
      await api.updateMedicine(editingMedicineId, data);
      toast.success('Medicine updated successfully');
    } else {
      await api.createMedicine(data);
      toast.success('Medicine added successfully');
    }

    closeMedicineModal();
    loadInventory();
    loadAnalytics();
  } catch (error) {
    toast.error(error.message || 'Failed to save medicine');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-save"></i> Save Medicine';
  }
}

// ── Appointments ──
async function loadAdminAppointments() {
  try {
    const appointments = await api.getAppointments();
    const container = document.getElementById('admin-appointments-container');
    const statAppts = document.getElementById('stat-appointments');
    const statPending = document.getElementById('stat-pending');

    if (statAppts) statAppts.textContent = appointments.length;
    if (statPending) statPending.textContent = appointments.filter(a => a.status === 'pending').length;

    if (appointments.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-calendar-check"></i>
          <h3>No appointments</h3>
          <p>No appointment requests yet.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = appointments.map(appt => `
      <div class="appointment-card">
        <div class="appointment-header">
          <span class="appointment-patient">
            <i class="fas fa-user" style="color:var(--primary)"></i>
            ${appt.userId?.name || 'Unknown Patient'}
          </span>
          <span class="badge badge-status badge-${appt.status}">${appt.status}</span>
        </div>
        <div class="appointment-details">
          <div class="appointment-detail"><strong>Email:</strong> ${appt.userId?.email || 'N/A'}</div>
          <div class="appointment-detail"><strong>Date:</strong> ${new Date(appt.preferred_date).toLocaleDateString()}</div>
          <div class="appointment-detail"><strong>Time:</strong> ${appt.preferred_time}</div>
          <div class="appointment-detail"><strong>Symptoms:</strong> ${appt.symptoms || 'N/A'}</div>
          ${appt.duration ? `<div class="appointment-detail"><strong>Duration:</strong> ${appt.duration}</div>` : ''}
          ${appt.fever_status ? `<div class="appointment-detail"><strong>Fever:</strong> ${appt.fever_status}</div>` : ''}
          ${appt.prescription_file ? `<div class="appointment-detail"><a href="/uploads/${appt.prescription_file}" target="_blank" class="btn btn-outline btn-sm"><i class="fas fa-file-pdf"></i> View Prescription</a></div>` : ''}
          ${appt.doctor_notes ? `<div class="appointment-detail" style="grid-column:1/-1"><strong>Doctor's Notes:</strong> ${appt.doctor_notes}</div>` : ''}
        </div>
        ${appt.status === 'pending' ? `
          <div class="appointment-actions">
            <button class="btn btn-accent btn-sm" onclick="updateAppointment('${appt._id}', 'confirmed')">
              <i class="fas fa-check"></i> Confirm
            </button>
            <button class="btn btn-outline btn-sm" onclick="updateAppointment('${appt._id}', 'completed')">
              <i class="fas fa-check-double"></i> Complete
            </button>
            <button class="btn btn-danger btn-sm" onclick="updateAppointment('${appt._id}', 'cancelled')">
              <i class="fas fa-times"></i> Cancel
            </button>
            <button class="btn btn-outline btn-sm" onclick="addDoctorNotes('${appt._id}')">
              <i class="fas fa-sticky-note"></i> Add Notes
            </button>
          </div>
        ` : appt.status === 'confirmed' ? `
          <div class="appointment-actions">
            <button class="btn btn-accent btn-sm" onclick="updateAppointment('${appt._id}', 'completed')">
              <i class="fas fa-check-double"></i> Mark Complete
            </button>
            <button class="btn btn-outline btn-sm" onclick="addDoctorNotes('${appt._id}')">
              <i class="fas fa-sticky-note"></i> Add Notes
            </button>
          </div>
        ` : ''}
      </div>
    `).join('');
  } catch (error) {
    toast.error('Failed to load appointments');
  }
}

async function updateAppointment(id, status) {
  try {
    await api.updateAppointmentStatus(id, { status });
    toast.success(`Appointment ${status}`);
    loadAdminAppointments();
    loadAnalytics();
  } catch (error) {
    toast.error('Failed to update appointment');
  }
}

async function addDoctorNotes(id) {
  const notes = prompt('Enter doctor notes for this appointment:');
  if (notes === null) return;

  try {
    await api.updateAppointmentStatus(id, { doctor_notes: notes });
    toast.success('Notes added successfully');
    loadAdminAppointments();
  } catch (error) {
    toast.error('Failed to add notes');
  }
}

// ── Analytics (Chart.js) ──
let chartInstances = {};

async function loadAnalytics() {
  try {
    const [symptomAnalytics, appointmentAnalytics, stockData] = await Promise.all([
      api.getAnalytics().catch(() => ({ top_medicines: [], daily_consultations: [], total_consultations: 0, critical_cases: 0 })),
      api.getAppointmentAnalytics().catch(() => ({ daily_appointments: [], status_breakdown: {}, total: 0 })),
      api.getStockAnalytics().catch(() => [])
    ]);

    // Update stat cards
    const statConsultations = document.getElementById('stat-consultations');
    if (statConsultations) statConsultations.textContent = symptomAnalytics.total_consultations;

    renderTopMedicinesChart(symptomAnalytics.top_medicines);
    renderDailyAppointmentsChart(appointmentAnalytics.daily_appointments);
    renderStockChart(stockData);
    renderStatusChart(appointmentAnalytics.status_breakdown);
  } catch (error) {
    console.error('Failed to load analytics:', error);
  }
}

function renderTopMedicinesChart(data) {
  const ctx = document.getElementById('chart-top-medicines');
  if (!ctx) return;

  if (chartInstances.topMedicines) chartInstances.topMedicines.destroy();

  chartInstances.topMedicines = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.name),
      datasets: [{
        label: 'Times Requested',
        data: data.map(d => d.count),
        backgroundColor: [
          'rgba(14, 165, 233, 0.7)',
          'rgba(16, 185, 129, 0.7)',
          'rgba(139, 92, 246, 0.7)',
          'rgba(245, 158, 11, 0.7)',
          'rgba(239, 68, 68, 0.7)',
          'rgba(236, 72, 153, 0.7)',
          'rgba(20, 184, 166, 0.7)',
          'rgba(99, 102, 241, 0.7)',
          'rgba(251, 146, 60, 0.7)',
          'rgba(168, 85, 247, 0.7)'
        ],
        borderColor: [
          '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444',
          '#ec4899', '#14b8a6', '#6366f1', '#fb923c', '#a855f7'
        ],
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        title: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { color: '#94a3b8', stepSize: 1 },
          grid: { color: 'rgba(148, 163, 184, 0.1)' }
        },
        x: {
          ticks: { color: '#94a3b8', maxRotation: 45 },
          grid: { display: false }
        }
      }
    }
  });
}

function renderDailyAppointmentsChart(data) {
  const ctx = document.getElementById('chart-daily-appointments');
  if (!ctx) return;

  if (chartInstances.dailyAppts) chartInstances.dailyAppts.destroy();

  chartInstances.dailyAppts = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => {
        const date = new Date(d.date);
        return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      }),
      datasets: [{
        label: 'Appointments',
        data: data.map(d => d.count),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#10b981',
        pointRadius: 5,
        pointHoverRadius: 7
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { color: '#94a3b8', stepSize: 1 },
          grid: { color: 'rgba(148, 163, 184, 0.1)' }
        },
        x: {
          ticks: { color: '#94a3b8' },
          grid: { display: false }
        }
      }
    }
  });
}

function renderStockChart(data) {
  const ctx = document.getElementById('chart-stock-levels');
  if (!ctx) return;

  if (chartInstances.stock) chartInstances.stock.destroy();

  const colors = data.map(d =>
    d.stock_quantity < 10 ? 'rgba(239, 68, 68, 0.7)' :
    d.stock_quantity < 30 ? 'rgba(245, 158, 11, 0.7)' :
    'rgba(16, 185, 129, 0.7)'
  );

  chartInstances.stock = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.name),
      datasets: [{
        label: 'Stock Quantity',
        data: data.map(d => d.stock_quantity),
        backgroundColor: colors,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(148, 163, 184, 0.1)' }
        },
        y: {
          ticks: { color: '#94a3b8' },
          grid: { display: false }
        }
      }
    }
  });
}

function renderStatusChart(data) {
  const ctx = document.getElementById('chart-status');
  if (!ctx) return;

  if (chartInstances.status) chartInstances.status.destroy();

  chartInstances.status = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Pending', 'Confirmed', 'Completed', 'Cancelled'],
      datasets: [{
        data: [data.pending || 0, data.confirmed || 0, data.completed || 0, data.cancelled || 0],
        backgroundColor: [
          'rgba(245, 158, 11, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(14, 165, 233, 0.8)',
          'rgba(239, 68, 68, 0.8)'
        ],
        borderColor: '#1e293b',
        borderWidth: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#94a3b8', padding: 16, usePointStyle: true }
        }
      },
      cutout: '65%'
    }
  });
}
