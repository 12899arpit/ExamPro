/* ============================================================
   EXAMPRO — admin.js
   PIN gate, tab switching, question CRUD, users view,
   all-results view, and CSV exports.
   ============================================================ */

// ── PIN Gate ──────────────────────────────────────────────────
const ADMIN_PIN = localStorage.getItem('exampro_admin_pin') || '1234';
let   pinBuffer = '';

const pinOverlay  = document.getElementById('pinOverlay');
const adminShell  = document.getElementById('adminShell');
const pinDots     = [0,1,2,3].map(i => document.getElementById('dot' + i));
const pinErrEl    = document.getElementById('pinErr');

// Numpad buttons
document.querySelectorAll('.pad-btn').forEach(btn => {
  btn.addEventListener('click', () => handlePin(btn.dataset.n));
});
// Keyboard support
document.addEventListener('keydown', e => {
  if (adminShell.style.display !== 'none') return; // PIN already passed
  if (e.key >= '0' && e.key <= '9') handlePin(e.key);
  if (e.key === 'Backspace') handlePin('del');
  if (e.key === 'Enter') handlePin('ok');
});

function handlePin(n) {
  if (n === 'del') {
    pinBuffer = pinBuffer.slice(0, -1);
    refreshDots(false);
    return;
  }
  if (n === 'ok') {
    validatePin();
    return;
  }
  if (pinBuffer.length >= 4) return;
  pinBuffer += n;
  refreshDots(false);
  if (pinBuffer.length === 4) validatePin();
}

function refreshDots(error) {
  pinDots.forEach((d, i) => {
    d.className = 'pin-dot';
    if (i < pinBuffer.length) d.classList.add(error ? 'error' : 'filled');
  });
}

function validatePin() {
  if (pinBuffer === ADMIN_PIN) {
    pinErrEl.textContent = '';
    pinOverlay.style.display = 'none';
    adminShell.style.display = 'flex';
    initAdmin();
  } else {
    refreshDots(true);
    pinErrEl.textContent = 'Incorrect PIN. Try again.';
    pinBuffer = '';
    setTimeout(() => {
      refreshDots(false);
      pinErrEl.textContent = '';
    }, 900);
  }
}

// ── Default question bank (from exam.js) ─────────────────────
const DEFAULT_QUESTIONS = [
  { category:'math',    q:'What is the value of √144?',              options:['10','11','12','13'],                                                      answer:'12' },
  { category:'math',    q:'If 3x + 7 = 22, what is the value of x?', options:['3','4','5','6'],                                                          answer:'5' },
  { category:'math',    q:'What is 15% of 200?',                     options:['20','25','30','35'],                                                       answer:'30' },
  { category:'tech',    q:'Which language runs natively in a web browser?', options:['Python','Java','JavaScript','C++'],                                 answer:'JavaScript' },
  { category:'tech',    q:'What does "HTTP" stand for?',             options:['HyperText Transfer Protocol','High Transfer Text Protocol','HyperText Transmission Process','Hybrid Transfer Text Protocol'], answer:'HyperText Transfer Protocol' },
  { category:'tech',    q:'Which data structure follows LIFO?',      options:['Queue','Stack','Linked List','Tree'],                                      answer:'Stack' },
  { category:'tech',    q:'Time complexity of binary search?',       options:['O(n)','O(n²)','O(log n)','O(1)'],                                         answer:'O(log n)' },
  { category:'science', q:'Chemical symbol for Gold?',               options:['Go','Gd','Au','Ag'],                                                       answer:'Au' },
  { category:'science', q:'Which planet is the Red Planet?',         options:['Venus','Jupiter','Saturn','Mars'],                                         answer:'Mars' },
  { category:'science', q:'Speed of light in a vacuum (approx.)?',  options:['300,000 km/s','150,000 km/s','3,000 km/s','1,080 km/s'],                  answer:'300,000 km/s' },
];

// ── Helpers ───────────────────────────────────────────────────
const $ = id => document.getElementById(id);
function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}
function fmtDuration(sec) {
  if (!sec) return '—';
  const m = Math.floor(sec / 60), s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function cap(str) { return str.charAt(0).toUpperCase() + str.slice(1); }

// ── Questions storage ─────────────────────────────────────────
function getQuestions() {
  const stored = localStorage.getItem('exampro_questions');
  if (stored) return JSON.parse(stored);
  // First visit: seed with defaults
  localStorage.setItem('exampro_questions', JSON.stringify(DEFAULT_QUESTIONS));
  return DEFAULT_QUESTIONS;
}
function saveQuestions(qs) {
  localStorage.setItem('exampro_questions', JSON.stringify(qs));
}

// ── Init (called after PIN passes) ───────────────────────────
function initAdmin() {
  setupTabs();
  renderQuestionsTab();
  renderUsersTab();
  renderResultsTab();
}

// ── Tab switching ─────────────────────────────────────────────
function setupTabs() {
  document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
      $('tab' + cap(btn.dataset.tab)).style.display = 'block';
    });
  });
}

// ══════════════════════════════════════════════════════════════
//  QUESTIONS TAB
// ══════════════════════════════════════════════════════════════
let editingIdx = null;  // null = add mode, number = edit mode

function renderQuestionsTab() {
  const qs = getQuestions();

  // Stats chips
  const cats = {};
  qs.forEach(q => { cats[q.category] = (cats[q.category] || 0) + 1; });

  const statsRow = $('qStatsRow');
  const entries  = [['Total', qs.length], ...Object.entries(cats).map(([k,v]) => [cap(k), v])];
  statsRow.innerHTML = entries.map(([l,v]) => `
    <div class="q-stat-chip">
      <span class="qsv">${v}</span>
      <span class="qsl">${l}</span>
    </div>
  `).join('');

  // Table
  const tbody = $('qTbody');
  tbody.innerHTML = '';
  qs.forEach((q, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="color:var(--text-3)">${i + 1}</td>
      <td class="q-text-cell">${q.q}</td>
      <td><span class="cat-badge ${q.category}">${cap(q.category)}</span></td>
      <td class="opts-cell">${q.options.join(' / ')}</td>
      <td style="color:var(--success); font-weight:600">${q.answer}</td>
      <td>
        <button class="icon-btn edit"   title="Edit"   onclick="openEditQ(${i})">✏️</button>
        <button class="icon-btn delete" title="Delete" onclick="openDeleteQ(${i})">🗑</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Add button
$('openAddQBtn').addEventListener('click', () => openQModal(null));

function openQModal(idx) {
  editingIdx = idx;
  $('qModalTitle').textContent = idx === null ? 'Add Question' : 'Edit Question';
  $('qFormErr').textContent = '';

  if (idx === null) {
    // Clear
    $('qText').value = '';
    $('qCategory').value = '';
    ['A','B','C','D'].forEach(l => $('opt' + l).value = '');
    $('qAnswer').value = '';
  } else {
    const q = getQuestions()[idx];
    $('qText').value     = q.q;
    $('qCategory').value = q.category;
    $('optA').value = q.options[0] || '';
    $('optB').value = q.options[1] || '';
    $('optC').value = q.options[2] || '';
    $('optD').value = q.options[3] || '';

    // Find which option letter matches the answer
    const letter = ['A','B','C','D'].find(l =>
      ($('opt' + l).value || '') === q.answer
    ) || '';
    $('qAnswer').value = letter;
  }
  $('qModal').classList.add('show');
}

window.openEditQ = function(idx) { openQModal(idx); };

$('cancelQModal').addEventListener('click', () => $('qModal').classList.remove('show'));
$('qModal').addEventListener('click', e => { if (e.target === $('qModal')) $('qModal').classList.remove('show'); });

$('qForm').addEventListener('submit', e => {
  e.preventDefault();
  const qText    = $('qText').value.trim();
  const category = $('qCategory').value;
  const optA     = $('optA').value.trim();
  const optB     = $('optB').value.trim();
  const optC     = $('optC').value.trim();
  const optD     = $('optD').value.trim();
  const ansLetter = $('qAnswer').value;

  if (!qText || !category || !optA || !optB || !optC || !optD || !ansLetter) {
    $('qFormErr').textContent = 'Please fill in all required fields.';
    return;
  }

  const optMap = { A:optA, B:optB, C:optC, D:optD };
  const answer = optMap[ansLetter];

  const newQ = {
    category,
    q: qText,
    options: [optA, optB, optC, optD],
    answer
  };

  const qs = getQuestions();
  if (editingIdx === null) {
    qs.push(newQ);
    showToast('Question added ✓');
  } else {
    qs[editingIdx] = newQ;
    showToast('Question updated ✓');
  }
  saveQuestions(qs);
  $('qModal').classList.remove('show');
  renderQuestionsTab();
});

// Delete
let deleteIdx = null;
window.openDeleteQ = function(idx) {
  deleteIdx = idx;
  $('deleteModal').classList.add('show');
};
$('cancelDelete').addEventListener('click', () => $('deleteModal').classList.remove('show'));
$('deleteModal').addEventListener('click', e => { if (e.target === $('deleteModal')) $('deleteModal').classList.remove('show'); });
$('confirmDelete').addEventListener('click', () => {
  if (deleteIdx === null) return;
  const qs = getQuestions();
  qs.splice(deleteIdx, 1);
  saveQuestions(qs);
  deleteIdx = null;
  $('deleteModal').classList.remove('show');
  renderQuestionsTab();
  showToast('Question deleted.');
});

// ══════════════════════════════════════════════════════════════
//  USERS TAB
// ══════════════════════════════════════════════════════════════
function renderUsersTab() {
  const users   = JSON.parse(localStorage.getItem('exampro_users') || '[]');
  const tbody   = $('usersTbody');
  tbody.innerHTML = '';

  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-3);padding:32px">No registered users yet.</td></tr>`;
    return;
  }

  users.forEach((u, i) => {
    const key      = 'exampro_results_' + u.email;
    const results  = JSON.parse(localStorage.getItem(key) || '[]');
    const attempts = results.length;
    const best     = attempts ? Math.max(...results.map(r => r.score)) + '%' : '—';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="color:var(--text-3)">${i + 1}</td>
      <td style="color:var(--text-1);font-weight:500">${u.firstName} ${u.lastName || ''}</td>
      <td>${u.email}</td>
      <td>${u.phone || '—'}</td>
      <td>${u.center ? cap(u.center.replace(/-/g,' ')) : '—'}</td>
      <td style="color:var(--text-1)">${attempts}</td>
      <td>
        <span class="score-badge ${best === '—' ? '' : parseInt(best) >= 70 ? 'pass' : parseInt(best) >= 40 ? 'warn' : 'fail'}">${best}</span>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Export users CSV
  $('exportUsersBtn').addEventListener('click', () => {
    const header = ['#','First Name','Last Name','Email','Phone','Center','Attempts','Best Score'];
    const rows   = users.map((u, i) => {
      const key     = 'exampro_results_' + u.email;
      const results = JSON.parse(localStorage.getItem(key) || '[]');
      const attempts = results.length;
      const best     = attempts ? Math.max(...results.map(r => r.score)) + '%' : '';
      return [i+1, u.firstName, u.lastName||'', u.email, u.phone||'', u.center||'', attempts, best];
    });
    downloadCSV('exampro_users', header, rows);
    showToast('Users CSV downloaded!');
  });
}

// ══════════════════════════════════════════════════════════════
//  RESULTS TAB
// ══════════════════════════════════════════════════════════════
function renderResultsTab() {
  const users   = JSON.parse(localStorage.getItem('exampro_users') || '[]');
  const tbody   = $('resultsTbody');
  tbody.innerHTML = '';

  // Gather all results across all users
  const allResults = [];
  users.forEach(u => {
    const key     = 'exampro_results_' + u.email;
    const results = JSON.parse(localStorage.getItem(key) || '[]');
    results.forEach(r => allResults.push({ user: u, ...r }));
  });

  // Sort newest first
  allResults.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (!allResults.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-3);padding:32px">No exam results yet.</td></tr>`;
    return;
  }

  allResults.forEach((r, i) => {
    const date = new Date(r.timestamp);
    const pct  = r.score;
    const gradeClass = pct >= 70 ? 'pass' : pct >= 40 ? 'warn' : 'fail';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="color:var(--text-3)">${i + 1}</td>
      <td style="color:var(--text-1);font-weight:500">${r.user.firstName} ${r.user.lastName || ''}<br>
        <span style="font-size:11px;color:var(--text-3)">${r.user.email}</span></td>
      <td>
        <div style="color:var(--text-1);font-weight:500">${date.toLocaleDateString([], {day:'2-digit',month:'short',year:'numeric'})}</div>
        <div style="font-size:11px;color:var(--text-3)">${date.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div>
      </td>
      <td><span class="score-badge ${gradeClass}">${pct}%</span></td>
      <td style="color:var(--text-1)">${r.rawScore}/${r.total}</td>
      <td>${fmtDuration(r.durationSec || 0)}</td>
      <td style="color:${r.autoSubmit ? 'var(--warn)' : 'var(--success)'};font-size:12px;font-weight:600">
        ${r.autoSubmit ? '⏱ Auto' : '✓ Manual'}
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Export all results CSV
  $('exportAllResultsBtn').addEventListener('click', () => {
    const header = ['#','Name','Email','Date','Time','Score (%)','Correct','Total','Duration (s)','Submitted'];
    const rows   = allResults.map((r, i) => {
      const d = new Date(r.timestamp);
      return [
        i+1,
        `${r.user.firstName} ${r.user.lastName||''}`,
        r.user.email,
        d.toLocaleDateString(),
        d.toLocaleTimeString(),
        r.score, r.rawScore, r.total,
        r.durationSec || 0,
        r.autoSubmit ? 'Auto' : 'Manual'
      ];
    });
    downloadCSV('exampro_all_results', header, rows);
    showToast('All results CSV downloaded!');
  });
}

// ── CSV helper ────────────────────────────────────────────────
function downloadCSV(name, header, rows) {
  const csv  = [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type:'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = name + '.csv';
  a.click(); URL.revokeObjectURL(url);
}
