/* ============================================================
   EXAMPRO — profile.js
   Auth guard, current details loading, validation, password
   strength meter, password updating, and localStorage saving.
   ============================================================ */

// ── Auth Guard ────────────────────────────────────────────────
const rawSession = localStorage.getItem('exampro_session') || sessionStorage.getItem('exampro_session');
const session = rawSession ? JSON.parse(rawSession) : null;
if (!session) {
  window.location.href = 'login_page.html';
}

const users = JSON.parse(localStorage.getItem('exampro_users') || '[]');
let currentUser = users.find(u => u.email.toLowerCase() === session.email.toLowerCase());

if (!currentUser) {
  // If not found in users registry, fallback to session values
  currentUser = session;
}

// ── DOM References ───────────────────────────────────────────
const $ = id => document.getElementById(id);
const toast = $('toast');

// Navigation / Sidebar
$('sidebarName').textContent   = `${currentUser.firstName} ${currentUser.lastName || ''}`.trim();
$('sidebarAvatar').textContent = currentUser.firstName.charAt(0).toUpperCase();

// Profile hero details
$('heroAvatar').textContent = currentUser.firstName.charAt(0).toUpperCase();
$('heroName').textContent   = `${currentUser.firstName} ${currentUser.lastName || ''}`.trim();
$('heroEmail').textContent  = currentUser.email;

// ── Statistics ────────────────────────────────────────────────
function loadStats() {
  const key = 'exampro_results_' + currentUser.email;
  const results = JSON.parse(localStorage.getItem(key) || '[]');
  const attempts = results.length;
  
  $('statAttempts').textContent = attempts;
  
  if (attempts > 0) {
    const scores = results.map(r => r.score);
    const best = Math.max(...scores);
    $('statBestScore').textContent = best + '%';
    if (best >= 70) $('statBestScore').className = 'hs-val green';
    else if (best >= 40) $('statBestScore').className = 'hs-val warn';
    else $('statBestScore').className = 'hs-val fail';
  } else {
    $('statBestScore').textContent = '—';
    $('statBestScore').className = 'hs-val';
  }
}
loadStats();

// ── Populate Forms ────────────────────────────────────────────
$('firstName').value    = currentUser.firstName;
$('lastName').value     = currentUser.lastName || '';
$('phone').value        = currentUser.phone || '';
$('centerSelect').value = currentUser.center || '';

// ── Eye Toggles (Show/Hide Password) ─────────────────────────
document.querySelectorAll('.eye-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = $(btn.dataset.target);
    if (target.type === 'password') {
      target.type = 'text';
      btn.textContent = '🙈';
    } else {
      target.type = 'password';
      btn.textContent = '👁️';
    }
  });
});

// ── Toast Helper ─────────────────────────────────────────────
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Logout ───────────────────────────────────────────────────
$('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('exampro_session');
  sessionStorage.removeItem('exampro_session');
  window.location.href = 'login_page.html';
});

// ── Validation Helpers ───────────────────────────────────────
function setError(input, msgId, message) {
  const inp = $(input);
  const msg = $(msgId);
  if (message) {
    inp.classList.add('invalid');
    msg.textContent = message;
    msg.classList.add('show');
    return false;
  } else {
    inp.classList.remove('invalid');
    msg.textContent = '';
    msg.classList.remove('show');
    return true;
  }
}

// ── Details Validation ──────────────────────────────────────
function validateDetails() {
  let isValid = true;

  // First Name
  const first = $('firstName').value.trim();
  if (!first) {
    isValid = setError('firstName', 'firstErr', 'First name is required.') && isValid;
    isValid = false;
  } else {
    setError('firstName', 'firstErr', '');
  }

  // Last Name
  const last = $('lastName').value.trim();
  if (!last) {
    isValid = setError('lastName', 'lastErr', 'Last name is required.') && isValid;
    isValid = false;
  } else {
    setError('lastName', 'lastErr', '');
  }

  // Phone (optional, but must be numeric if provided)
  const phone = $('phone').value.trim();
  if (phone && !/^\+?[0-9\s\-]{8,15}$/.test(phone)) {
    isValid = setError('phone', 'phoneErr', 'Please enter a valid phone number.') && isValid;
    isValid = false;
  } else {
    setError('phone', 'phoneErr', '');
  }

  // Center
  const center = $('centerSelect').value;
  if (!center) {
    isValid = setError('centerSelect', 'centerErr', 'Please select an exam center.') && isValid;
    isValid = false;
  } else {
    setError('centerSelect', 'centerErr', '');
  }

  return isValid;
}

// ── Submit Account Details ───────────────────────────────────
$('detailsForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!validateDetails()) return;

  const btn = $('saveDetailsBtn');
  btn.classList.add('loading');
  await new Promise(r => setTimeout(r, 800));

  // Load latest users array to avoid overwrite
  const latestUsers = JSON.parse(localStorage.getItem('exampro_users') || '[]');
  const idx = latestUsers.findIndex(u => u.email.toLowerCase() === currentUser.email.toLowerCase());

  const updatedUser = {
    ...currentUser,
    firstName: $('firstName').value.trim(),
    lastName: $('lastName').value.trim(),
    phone: $('phone').value.trim(),
    center: $('centerSelect').value
  };

  if (idx !== -1) {
    latestUsers[idx] = updatedUser;
  } else {
    latestUsers.push(updatedUser);
  }

  localStorage.setItem('exampro_users', JSON.stringify(latestUsers));
  
  // Sync current user context
  currentUser = updatedUser;

  // Sync session (maintaining remember-me settings)
  const isLocalStorageSession = localStorage.getItem('exampro_session') !== null;
  const sessionData = JSON.stringify({ email: currentUser.email, firstName: currentUser.firstName, lastName: currentUser.lastName });
  if (isLocalStorageSession) {
    localStorage.setItem('exampro_session', sessionData);
  } else {
    sessionStorage.setItem('exampro_session', sessionData);
  }

  // Update DOM headers
  $('sidebarName').textContent   = `${currentUser.firstName} ${currentUser.lastName || ''}`.trim();
  $('sidebarAvatar').textContent = currentUser.firstName.charAt(0).toUpperCase();
  $('heroAvatar').textContent = currentUser.firstName.charAt(0).toUpperCase();
  $('heroName').textContent   = `${currentUser.firstName} ${currentUser.lastName || ''}`.trim();

  btn.classList.remove('loading');
  showToast('Account details updated successfully!');
});

// ── Password Strength Checker ────────────────────────────────
const newPassInput = $('newPassword');
const strengthBar  = $('strengthBar');
const strengthText = $('strengthText');

newPassInput.addEventListener('input', () => {
  const val = newPassInput.value;
  if (!val) {
    strengthBar.style.width = '0%';
    strengthText.textContent = '';
    return;
  }

  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[a-z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  let width = '20%';
  let text = 'Too weak 🔴';
  let color = '#f87171'; // red

  if (score >= 5) {
    width = '100%';
    text = 'Strong ✅';
    color = '#34d399'; // green
  } else if (score >= 3) {
    width = '60%';
    text = 'Medium 🟡';
    color = '#fbbf24'; // yellow
  } else if (score >= 2) {
    width = '40%';
    text = 'Weak 🟠';
    color = '#fb923c'; // orange
  }

  strengthBar.style.width = width;
  strengthBar.style.backgroundColor = color;
  strengthText.textContent = text;
});

// ── Change Password Form Validation ──────────────────────────
function validatePasswordForm() {
  let isValid = true;

  const currentPass = $('currentPassword').value;
  const newPass     = $('newPassword').value;
  const confirmPass = $('confirmPassword').value;

  // Current password
  if (!currentPass) {
    isValid = setError('currentPassword', 'currentPassErr', 'Please enter your current password.') && isValid;
    isValid = false;
  } else if (currentPass !== currentUser.password) {
    isValid = setError('currentPassword', 'currentPassErr', 'Incorrect current password.') && isValid;
    isValid = false;
  } else {
    setError('currentPassword', 'currentPassErr', '');
  }

  // New password
  if (!newPass) {
    isValid = setError('newPassword', 'newPassErr', 'Please enter a new password.') && isValid;
    isValid = false;
  } else if (newPass.length < 6) {
    isValid = setError('newPassword', 'newPassErr', 'Password must be at least 6 characters.') && isValid;
    isValid = false;
  } else if (newPass === currentPass) {
    isValid = setError('newPassword', 'newPassErr', 'New password must be different.') && isValid;
    isValid = false;
  } else {
    setError('newPassword', 'newPassErr', '');
  }

  // Confirm password
  if (!confirmPass) {
    isValid = setError('confirmPassword', 'confirmPassErr', 'Please confirm your new password.') && isValid;
    isValid = false;
  } else if (newPass !== confirmPass) {
    isValid = setError('confirmPassword', 'confirmPassErr', 'Passwords do not match.') && isValid;
    isValid = false;
  } else {
    setError('confirmPassword', 'confirmPassErr', '');
  }

  return isValid;
}

// ── Submit Change Password ───────────────────────────────────
$('passwordForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!validatePasswordForm()) return;

  const btn = $('savePassBtn');
  btn.classList.add('loading');
  await new Promise(r => setTimeout(r, 1000));

  // Update user in users array
  const latestUsers = JSON.parse(localStorage.getItem('exampro_users') || '[]');
  const idx = latestUsers.findIndex(u => u.email.toLowerCase() === currentUser.email.toLowerCase());

  currentUser.password = $('newPassword').value;

  if (idx !== -1) {
    latestUsers[idx] = currentUser;
  } else {
    latestUsers.push(currentUser);
  }

  localStorage.setItem('exampro_users', JSON.stringify(latestUsers));

  // Reset inputs
  $('currentPassword').value = '';
  $('newPassword').value = '';
  $('confirmPassword').value = '';
  strengthBar.style.width = '0%';
  strengthText.textContent = '';

  btn.classList.remove('loading');
  showToast('Password updated successfully!');
});

// ── Button Ripples ───────────────────────────────────────────
document.querySelectorAll('.btn-primary').forEach(btn => {
  btn.addEventListener('click', function (e) {
    if (this.classList.contains('loading')) return;
    const r = document.createElement('span');
    r.className = 'ripple';
    const rect = this.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px`;
    this.appendChild(r);
    setTimeout(() => r.remove(), 600);
  });
});
