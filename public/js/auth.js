// ═══════════════════════════════════════════
// MediAssist - Authentication Logic
// ═══════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Redirect if already logged in
  if (api.isLoggedIn()) {
    const user = api.getUser();
    if (user.role === 'admin') {
      window.location.href = '/admin';
    } else {
      window.location.href = '/dashboard';
    }
    return;
  }

  // Tab switching
  const tabs = document.querySelectorAll('.auth-tab');
  const forms = document.querySelectorAll('.auth-form');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach(t => t.classList.remove('active'));
      forms.forEach(f => f.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`${target}-form`).classList.add('active');
    });
  });

  // Login form
  const loginForm = document.getElementById('login-form');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = loginForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner spinner-inline"></div> Signing in...';

    try {
      const data = await api.login({
        email: document.getElementById('login-email').value.trim(),
        password: document.getElementById('login-password').value
      });

      api.setAuth(data.token, data.user);
      toast.success('Welcome back, ' + data.user.name + '!');

      setTimeout(() => {
        if (data.user.role === 'admin') {
          window.location.href = '/admin';
        } else {
          window.location.href = '/dashboard';
        }
      }, 500);
    } catch (error) {
      toast.error(error.message || 'Login failed');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    }
  });

  // Register form
  const registerForm = document.getElementById('register-form');
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = registerForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner spinner-inline"></div> Creating account...';

    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
      return;
    }

    // Gather chronic conditions
    const chronicConditions = [];
    document.querySelectorAll('#register-form input[name="chronic"]:checked').forEach(cb => {
      chronicConditions.push(cb.value);
    });

    try {
      const data = await api.register({
        name: document.getElementById('register-name').value.trim(),
        email: document.getElementById('register-email').value.trim(),
        password,
        age: parseInt(document.getElementById('register-age').value) || 25,
        chronic_conditions: chronicConditions
      });

      api.setAuth(data.token, data.user);
      toast.success('Account created successfully!');

      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 500);
    } catch (error) {
      toast.error(error.message || 'Registration failed');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
    }
  });
});
