/* ============================================================
   EXAMPRO — result.js
   Reads last attempt from localStorage, renders score ring,
   category breakdown, and full answer review.
   ============================================================ */

// ── Load attempt ──────────────────────────────────────────────
const attempt = JSON.parse(localStorage.getItem('exampro_last_attempt') || 'null');

// Allow retake: clear submission lock when coming to result
sessionStorage.removeItem('exampro_submitted');

if (!attempt) {
  // No result data — show fallback
  document.getElementById('heroTitle').textContent = 'No Result Found';
  document.getElementById('heroSub').textContent = 'Complete an exam first to see your result here.';
  document.getElementById('ringPct').textContent = '—';
  document.getElementById('ringLabel').textContent = 'N/A';
  ['chipCorrect','chipWrong','chipSkipped','chipTime'].forEach(id => {
    document.getElementById(id).textContent = '—';
  });
} else {
  renderResult(attempt);
}

// ── Render ────────────────────────────────────────────────────
function renderResult(a) {
  const pct       = a.score;           // already a percentage
  const correct   = a.rawScore;
  const total     = a.total;
  const wrong     = a.breakdown.filter(b => b.chosen && !b.isCorrect).length;
  const skipped   = a.breakdown.filter(b => !b.chosen).length;
  const durationStr = fmtDuration(a.durationSec || 0);

  // ── Hero info ────────────────────────────────────────────────
  const level = pct >= 80 ? 'Excellent' : pct >= 60 ? 'Passed' : pct >= 40 ? 'Needs Work' : 'Failed';
  const emoji = pct >= 80 ? '🏆' : pct >= 60 ? '✅' : pct >= 40 ? '💡' : '❌';

  document.getElementById('heroTitle').textContent = `${emoji} ${level}!`;
  document.getElementById('heroSub').textContent =
    `You scored ${correct} out of ${total} questions correctly — ${
      a.autoSubmit ? 'auto-submitted (time ran out)' : 'submitted manually'
    }. Taken on ${new Date(a.timestamp).toLocaleString()}.`;

  document.getElementById('chipCorrect').textContent = correct;
  document.getElementById('chipWrong').textContent   = wrong;
  document.getElementById('chipSkipped').textContent = skipped;
  document.getElementById('chipTime').textContent    = durationStr;

  // ── SVG ring ─────────────────────────────────────────────────
  const circumference = 2 * Math.PI * 52;  // r=52
  const ringFill = document.getElementById('ringFill');
  const ringPct  = document.getElementById('ringPct');
  const ringLabel = document.getElementById('ringLabel');

  // colour class
  const colClass = pct >= 70 ? 'pass' : pct >= 40 ? 'warn' : 'fail';
  ringFill.classList.add(colClass);
  ringLabel.textContent = level;

  // Animate ring
  let current = 0;
  const target = pct;
  const tick = setInterval(() => {
    current = Math.min(current + 1.5, target);
    const filled = (current / 100) * circumference;
    ringFill.style.strokeDasharray = `${filled} ${circumference - filled}`;
    ringPct.textContent = Math.round(current) + '%';
    if (current >= target) clearInterval(tick);
  }, 16);

  // ── Category breakdown ────────────────────────────────────────
  const cats = {};
  a.breakdown.forEach(b => {
    if (!cats[b.category]) cats[b.category] = { correct: 0, total: 0 };
    cats[b.category].total++;
    if (b.isCorrect) cats[b.category].correct++;
  });

  const catList = document.getElementById('categoryList');
  catList.innerHTML = '';
  Object.entries(cats).forEach(([cat, data]) => {
    const pctCat = Math.round((data.correct / data.total) * 100);
    const row = document.createElement('div');
    row.className = 'cat-row';
    row.innerHTML = `
      <span class="cat-name">${cap(cat)}</span>
      <div class="cat-bar-wrap">
        <div class="cat-bar ${cat}" id="bar_${cat}" style="width:0%"></div>
      </div>
      <span class="cat-score">${data.correct}/${data.total}</span>
    `;
    catList.appendChild(row);
    // Animate bar
    setTimeout(() => {
      document.getElementById('bar_' + cat).style.width = pctCat + '%';
    }, 300);
  });

  // ── Answer review ─────────────────────────────────────────────
  renderReview(a.breakdown, 'all');

  // Filter tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderReview(a.breakdown, tab.dataset.filter);
    });
  });

  // ── Share ─────────────────────────────────────────────────────
  document.getElementById('shareBtn').addEventListener('click', () => {
    const text = `I scored ${pct}% (${correct}/${total}) on ExamPro! 🎯`;
    navigator.clipboard.writeText(text).then(() => showToast('Score copied to clipboard!')).catch(() => {
      showToast('Could not copy — try manually.');
    });
  });
}

// ── Render review items ───────────────────────────────────────
function renderReview(breakdown, filter) {
  const list = document.getElementById('reviewList');
  list.innerHTML = '';

  const filtered = breakdown.filter(b => {
    if (filter === 'correct') return b.isCorrect;
    if (filter === 'wrong')   return b.chosen && !b.isCorrect;
    if (filter === 'skipped') return !b.chosen;
    return true;
  });

  if (!filtered.length) {
    list.innerHTML = '<div class="empty-state">No questions match this filter.</div>';
    return;
  }

  filtered.forEach((b, idx) => {
    const cls   = b.isCorrect ? 'correct' : b.chosen ? 'wrong' : 'skipped';
    const num   = breakdown.indexOf(b) + 1;
    const item  = document.createElement('div');
    item.className = 'review-item ' + cls;

    let answerHtml = '';
    if (!b.chosen) {
      answerHtml = `<span class="ans-pill skipped-pill"><span class="pill-tag">SKIPPED</span>No answer selected</span>
                    <span class="ans-pill correct-ans"><span class="pill-tag">CORRECT</span>${b.correct}</span>`;
    } else if (b.isCorrect) {
      answerHtml = `<span class="ans-pill chosen-correct"><span class="pill-tag">YOUR ANSWER</span>${b.chosen}</span>`;
    } else {
      answerHtml = `<span class="ans-pill chosen-wrong"><span class="pill-tag">YOUR ANSWER</span>${b.chosen}</span>
                    <span class="ans-pill correct-ans"><span class="pill-tag">CORRECT</span>${b.correct}</span>`;
    }

    item.innerHTML = `
      <div class="ri-top">
        <div class="ri-num">Q${num}</div>
        <p class="ri-q">${b.question}</p>
      </div>
      <div class="ri-answers">${answerHtml}</div>
    `;
    list.appendChild(item);
  });
}

// ── Helpers ───────────────────────────────────────────────────
function fmtDuration(sec) {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function cap(str) { return str.charAt(0).toUpperCase() + str.slice(1); }

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}
