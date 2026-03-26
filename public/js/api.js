// ═══════════════════════════════════════════
// MediAssist - API Helper
// ═══════════════════════════════════════════

const API_BASE = '/api';

const api = {
  getToken() {
    return localStorage.getItem('mediassist_token');
  },

  getUser() {
    const user = localStorage.getItem('mediassist_user');
    return user ? JSON.parse(user) : null;
  },

  setAuth(token, user) {
    localStorage.setItem('mediassist_token', token);
    localStorage.setItem('mediassist_user', JSON.stringify(user));
  },

  clearAuth() {
    localStorage.removeItem('mediassist_token');
    localStorage.removeItem('mediassist_user');
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  isAdmin() {
    const user = this.getUser();
    return user && user.role === 'admin';
  },

  headers() {
    const headers = { 'Content-Type': 'application/json' };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  },

  async request(endpoint, method = 'GET', body = null) {
    const config = {
      method,
      headers: this.headers()
    };

    if (body && method !== 'GET') {
      config.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }

      return data;
    } catch (error) {
      if (error.message === 'Token is not valid') {
        this.clearAuth();
        window.location.href = '/';
      }
      throw error;
    }
  },

  async uploadFile(endpoint, formData) {
    const config = {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.getToken()}`
      },
      body: formData
    };

    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Upload failed');
    }

    return data;
  },

  // Auth
  register: (data) => api.request('/auth/register', 'POST', data),
  login: (data) => api.request('/auth/login', 'POST', data),

  // User
  getProfile: () => api.request('/user/profile'),
  updateProfile: (data) => api.request('/user/profile', 'PUT', data),

  // Medicines
  getMedicines: (query = '') => api.request(`/medicines${query ? `?${query}` : ''}`),
  createMedicine: (data) => api.request('/medicines', 'POST', data),
  updateMedicine: (id, data) => api.request(`/medicines/${id}`, 'PUT', data),
  deleteMedicine: (id) => api.request(`/medicines/${id}`, 'DELETE'),
  getStockAnalytics: () => api.request('/medicines/analytics/stock'),

  // Symptoms
  checkSymptoms: (data) => api.request('/symptoms/check', 'POST', data),
  getHistory: () => api.request('/symptoms/history'),
  getAnalytics: () => api.request('/symptoms/analytics'),

  // Appointments
  createAppointment: (data) => api.request('/appointments', 'POST', data),
  getAppointments: () => api.request('/appointments'),
  updateAppointmentStatus: (id, data) => api.request(`/appointments/${id}/status`, 'PUT', data),
  getAppointmentAnalytics: () => api.request('/appointments/analytics')
};

// ═══════════════════════════════════════════
// MediAssist - Theme Manager
// ═══════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  const toggleBtns = document.querySelectorAll('.theme-toggle');
  
  if (toggleBtns.length > 0) {
    const isLightMode = localStorage.getItem('mediassist_theme') === 'light';
    
    if (isLightMode) {
      document.body.classList.add('light-theme');
      toggleBtns.forEach(btn => btn.innerHTML = '<i class="fas fa-moon"></i>');
    }
    
    toggleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        const isLight = document.body.classList.contains('light-theme');
        localStorage.setItem('mediassist_theme', isLight ? 'light' : 'dark');
        
        toggleBtns.forEach(b => {
          b.innerHTML = isLight ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
        });
      });
    });
  }
});
