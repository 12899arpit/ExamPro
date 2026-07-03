/* ============================================================
   EXAMPRO — history.js
   Reads all past attempts for current user, renders stats,
   a pure-canvas trend chart, and a sortable table.
   ============================================================ */

// ── Auth ──────────────────────────────────────────────────────
const rawSession = localStorage.getItem('exampro_session') ||
                   sessionStorage.getItem('exampro_session');
const session = rawSession ? JSON.parse(rawSession) : null;
if (!session) { window.location.href = 'login_page.html'; }

const firstName = session.firstName || session.name || 'Student';
const lastName  = session.lastName  || '';

document.getElementById('sidebarName').textContent   = `${firstName} ${lastName}`.trim();
document.getElementById('sidebarAvatar').textContent = firstName.charAt(0).toUpperCase();

document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('exampro_session');
  sessionStorage.removeItem('exampro_session');
  window.location.href = 'login_page.html';
});

// ── Load results ──────────────────────────────────────────────
const key     = 'exampro_results_' + session.email;
let   results = JSON.parse(localStorage.getItem(key) || '[]');
const bestScore = results.length ? Math.max(...results.map(r => r.score)) : -1;

// ── DOM refs ──────────────────────────────────────────────────
const emptyState = document.getElementById('emptyState');
const statsRow   = document.getElementById('statsRow');
const chartCard  = document.getElementById('chartCard');
const tableCard  = document.getElementById('tableCard');
const tbody      = document.getElementById('historyTbody');
const sortSelect = document.getElementById('sortSelect');

// ── Show / hide based on data ─────────────────────────────────
if (!results.length) {
  emptyState.style.display = 'flex';
  statsRow.style.display   = 'none';
  chartCard.style.display  = 'none';
  tableCard.style.display  = 'none';
} else {
  emptyState.style.display = 'none';
  renderStats();
  renderChart();
  renderTable(sortedResults('newest'));
}

// ── Stat cards ────────────────────────────────────────────────
function renderStats() {
  const scores  = results.map(r => r.score);
  const best    = Math.max(...scores);
  const avg     = Math.round(scores.reduce((a,b) => a+b, 0) / scores.length);
  const total   = results.length;
  const totTime = results.reduce((a,r) => a + (r.durationSec || 0), 0);

  document.getElementById('msTotalAttempts').textContent = total;
  document.getElementById('msBestScore').textContent     = best + '%';
  document.getElementById('msAvgScore').textContent      = avg + '%';
  document.getElementById('msTotalTime').textContent     = fmtDuration(totTime);
}

// ── Trend chart (pure Canvas) ─────────────────────────────────
function renderChart() {
  const canvas = document.getElementById('trendChart');
  const ctx    = canvas.getContext('2d');

  // Resize canvas to actual display pixels
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width  = rect.width  * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  const W = rect.width;
  const H = rect.height;

  const scores  = results.map(r => r.score);
  const labels  = results.map(r => new Date(r.timestamp).toLocaleDateString([], { month:'short', day:'numeric' }));
  const maxScore = 100;
  const padL = 36, padR = 20, padT = 16, padB = 32;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  // Grid lines
  [0, 25, 50, 75, 100].forEach(v => {
    const y = padT + chartH - (v / maxScore) * chartH;
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.moveTo(padL, y); ctx.lineTo(W - padR, y);
    ctx.stroke();

    // Y labels
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(v + '%', padL - 6, y + 4);
  });

  if (scores.length < 2) {
    // Single point — just draw a dot
    const x = padL + chartW / 2;
    const y = padT + chartH - (scores[0] / maxScore) * chartH;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#6366f1';
    ctx.fill();
    return;
  }

  const xStep = chartW / (scores.length - 1);

  // Points
  const pts = scores.map((s, i) => ({
    x: padL + i * xStep,
    y: padT + chartH - (s / maxScore) * chartH
  }));

  // Gradient fill below line
  const grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
  grad.addColorStop(0, 'rgba(99,102,241,0.35)');
  grad.addColorStop(1, 'rgba(99,102,241,0)');

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length-1].x, padT + chartH);
  ctx.lineTo(pts[0].x, padT + chartH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth   = 2.5;
  ctx.lineJoin    = 'round';
  ctx.stroke();

  // Dots
  pts.forEach((p, i) => {
    const s = scores[i];
    const col = s >= 70 ? '#34d399' : s >= 40 ? '#fbbf24' : '#f87171';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.strokeStyle = '#0b0f1a';
    ctx.lineWidth = 2;
    ctx.fill(); ctx.stroke();
  });

  // X labels (only first, last, and max 3 in between)
  const step = Math.max(1, Math.floor(scores.length / 4));
  ctx.fillStyle = 'rgba(148,163,184,0.7)';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'center';
  scores.forEach((_, i) => {
    if (i === 0 || i === scores.length - 1 || i % step === 0) {
      ctx.fillText(labels[i], pts[i].x, H - 4);
    }
  });
}

// ── Table ─────────────────────────────────────────────────────
function sortedResults(order) {
  const sorted = [...results];
  if (order === 'newest') sorted.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
  if (order === 'oldest') sorted.sort((a,b) => new Date(a.timestamp) - new Date(b.timestamp));
  if (order === 'best')   sorted.sort((a,b) => b.score - a.score);
  if (order === 'worst')  sorted.sort((a,b) => a.score - b.score);
  return sorted;
}

function renderTable(data) {
  tbody.innerHTML = '';
  data.forEach((r, idx) => {
    const pct     = r.score;
    const gradeClass = pct >= 70 ? 'pass' : pct >= 40 ? 'warn' : 'fail';
    const isBest  = pct === bestScore;
    const date    = new Date(r.timestamp);
    const dateStr = date.toLocaleDateString([], { day:'2-digit', month:'short', year:'numeric' });
    const timeStr = date.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
    const dur     = fmtDuration(r.durationSec || 0);

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="color:var(--text-3); font-size:12px;">${idx + 1}</td>
      <td>
        <div style="color:var(--text-1); font-weight:500;">${dateStr}</div>
        <div style="font-size:11px; color:var(--text-3);">${timeStr}</div>
      </td>
      <td>
        <span class="score-badge ${gradeClass} ${isBest ? 'best' : ''}">${pct}%</span>
        ${isBest ? ' <span style="font-size:11px;color:var(--warn)">🏆 Best</span>' : ''}
      </td>
      <td style="color:var(--text-1);">${r.rawScore}/${r.total}</td>
      <td>${dur}</td>
      <td>
        <span class="status-badge ${r.autoSubmit ? 'auto' : 'manual'}">
          ${r.autoSubmit ? '⏱ Auto' : '✓ Manual'}
        </span>
      </td>
      <td>
        <button class="view-btn" onclick="viewAttempt(${results.indexOf(r)})">View</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Sort select
sortSelect.addEventListener('change', () => {
  renderTable(sortedResults(sortSelect.value));
});

// View attempt detail — load it and navigate to result
window.viewAttempt = function(idx) {
  localStorage.setItem('exampro_last_attempt', JSON.stringify(results[idx]));
  window.location.href = 'result.html';
};

// ── Clear history ─────────────────────────────────────────────
const clearModal   = document.getElementById('clearModal');
const cancelClear  = document.getElementById('cancelClear');
const confirmClear = document.getElementById('confirmClear');

document.getElementById('clearBtn').addEventListener('click', () => {
  clearModal.classList.add('show');
});
cancelClear.addEventListener('click', () => clearModal.classList.remove('show'));
clearModal.addEventListener('click', e => { if (e.target === clearModal) clearModal.classList.remove('show'); });

confirmClear.addEventListener('click', () => {
  localStorage.removeItem(key);
  clearModal.classList.remove('show');
  showToast('History cleared.');
  setTimeout(() => location.reload(), 800);
});

// ── Export CSV ────────────────────────────────────────────────
document.getElementById('exportBtn').addEventListener('click', () => {
  if (!results.length) { showToast('No data to export.'); return; }

  const header = ['#','Date','Time','Score (%)','Correct','Total','Duration (s)','Submitted'];
  const rows   = results.map((r, i) => {
    const d = new Date(r.timestamp);
    return [
      i + 1,
      d.toLocaleDateString(),
      d.toLocaleTimeString(),
      r.score,
      r.rawScore,
      r.total,
      r.durationSec || 0,
      r.autoSubmit ? 'Auto' : 'Manual'
    ];
  });

  const csv = [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type:'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `exampro_history_${session.email}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV downloaded!');
});

// ── Helpers ───────────────────────────────────────────────────
function fmtDuration(sec) {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}
