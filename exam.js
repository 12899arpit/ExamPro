/* ============================================================
   EXAMPRO — exam.js  (full rewrite)
   ============================================================ */

// ── Config ───────────────────────────────────────────────────
const CONFIG = {
  shuffleQuestions: true,   // randomise question order each attempt
  shuffleOptions: true,   // randomise answer option order
  durationMinutes: 10      // exam duration
};

// ── Question bank (10 Qs, 3 categories) ─────────────────────
const QUESTION_BANK = [
  // ── Math
  {
    category: 'math',
    q: 'What is the value of √144?',
    options: ['10', '11', '12', '13'],
    answer: '12'
  },
  {
    category: 'math',
    q: 'If 3x + 7 = 22, what is the value of x?',
    options: ['3', '4', '5', '6'],
    answer: '5'
  },
  {
    category: 'math',
    q: 'What is 15% of 200?',
    options: ['20', '25', '30', '35'],
    answer: '30'
  },
  // ── Tech
  {
    category: 'tech',
    q: 'Which language runs natively in a web browser?',
    options: ['Python', 'Java', 'JavaScript', 'C++'],
    answer: 'JavaScript'
  },
  {
    category: 'tech',
    q: 'What does "HTTP" stand for?',
    options: [
      'HyperText Transfer Protocol',
      'High Transfer Text Protocol',
      'HyperText Transmission Process',
      'Hybrid Transfer Text Protocol'
    ],
    answer: 'HyperText Transfer Protocol'
  },
  {
    category: 'tech',
    q: 'Which data structure follows Last In, First Out (LIFO)?',
    options: ['Queue', 'Stack', 'Linked List', 'Tree'],
    answer: 'Stack'
  },
  {
    category: 'tech',
    q: 'What is the time complexity of binary search?',
    options: ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'],
    answer: 'O(log n)'
  },
  // ── Science
  {
    category: 'science',
    q: 'What is the chemical symbol for Gold?',
    options: ['Go', 'Gd', 'Au', 'Ag'],
    answer: 'Au'
  },
  {
    category: 'science',
    q: 'Which planet is known as the Red Planet?',
    options: ['Venus', 'Jupiter', 'Saturn', 'Mars'],
    answer: 'Mars'
  },
  {
    category: 'science',
    q: 'What is the speed of light in a vacuum (approx.)?',
    options: ['300,000 km/s', '150,000 km/s', '3,000 km/s', '1,080 km/s'],
    answer: '300,000 km/s'
  }
];

// ── Auth guard: block access after submission ─────────────────
const submitted = sessionStorage.getItem('exampro_submitted');
if (submitted === 'yes') {
  window.location.href = 'result.html';
}

// ── Shuffle helper ────────────────────────────────────────────
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Prepare questions ─────────────────────────────────────────
function getQuestions() {
  const stored = localStorage.getItem('exampro_questions');
  if (stored) return JSON.parse(stored);
  localStorage.setItem('exampro_questions', JSON.stringify(QUESTION_BANK));
  return QUESTION_BANK;
}

const activeQuestions = getQuestions();
let questions = CONFIG.shuffleQuestions ? shuffle(activeQuestions) : [...activeQuestions];
if (CONFIG.shuffleOptions) {
  questions = questions.map(q => {
    const opts = shuffle(q.options);
    return { ...q, options: opts };
  });
}

// ── State ─────────────────────────────────────────────────────
let current = 0;                             // current question index
let answers = new Array(questions.length).fill(null);   // selected answer per Q
let flagged = new Array(questions.length).fill(false);  // marked for review
let timerSeconds = CONFIG.durationMinutes * 60;
let timerInterval = null;
let examStartTime = Date.now();

// ── DOM refs ──────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const qText = $('qText');
const qBadge = $('qBadge');
const qCounter = $('qCounter');
const optsCont = $('optionsContainer');
const prevBtn = $('prevBtn');
const nextBtn = $('nextBtn');
const reviewBtn = $('reviewBtn');
const submitBtn = $('submitBtn');
const navGrid = $('navGrid');
const progressFill = $('progressFill');
const timerPill = $('timerPill');
const timerDisplay = $('timerDisplay');
const confirmModal = $('confirmModal');

// ── Build navigator grid (once) ───────────────────────────────
function buildNavGrid() {
  navGrid.innerHTML = '';
  questions.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'nav-dot';
    dot.textContent = i + 1;
    dot.addEventListener('click', () => goTo(i));
    navGrid.appendChild(dot);
  });
}

// ── Update navigator dots ─────────────────────────────────────
function updateNav() {
  const dots = navGrid.querySelectorAll('.nav-dot');
  dots.forEach((dot, i) => {
    dot.className = 'nav-dot';
    if (i === current) dot.classList.add('current');
    else if (answers[i]) dot.classList.add('answered');
    if (flagged[i]) dot.classList.add('review');
  });
}

// ── Update sidebar stats ──────────────────────────────────────
function updateStats() {
  const answered = answers.filter(Boolean).length;
  const unanswered = questions.length - answered;
  const reviews = flagged.filter(Boolean).length;
  $('statAnswered').textContent = answered;
  $('statUnanswered').textContent = unanswered;
  $('statReview').textContent = reviews;

  // Progress bar = answered / total
  const pct = (answered / questions.length) * 100;
  progressFill.style.width = pct + '%';
}

// ── Render current question ───────────────────────────────────
function render() {
  const q = questions[current];

  // Badge
  qBadge.textContent = q.category.charAt(0).toUpperCase() + q.category.slice(1);
  qBadge.className = 'q-badge ' + q.category;

  // Counter
  qCounter.textContent = `Question ${current + 1} of ${questions.length}`;

  // Question text (fade swap)
  qText.style.opacity = '0';
  setTimeout(() => {
    qText.textContent = q.q;
    qText.style.transition = 'opacity .25s';
    qText.style.opacity = '1';
  }, 120);

  // Options
  optsCont.innerHTML = '';
  const keys = ['A', 'B', 'C', 'D'];
  q.options.forEach((opt, idx) => {
    const label = document.createElement('label');
    label.className = 'option-label';
    if (answers[current] === opt) label.classList.add('selected');

    label.innerHTML = `
      <input type="radio" name="answer" value="${opt}" ${answers[current] === opt ? 'checked' : ''}>
      <span class="option-key">${keys[idx]}</span>
      <span class="option-text">${opt}</span>
    `;
    label.addEventListener('click', () => selectOption(opt, label));
    optsCont.appendChild(label);
  });

  // Buttons
  prevBtn.disabled = current === 0;
  nextBtn.textContent = current === questions.length - 1 ? 'Last Question' : 'Next →';
  nextBtn.disabled = current === questions.length - 1;

  // Review flag button
  reviewBtn.className = 'btn-review' + (flagged[current] ? ' flagged' : '');
  reviewBtn.querySelector ? null : null;  // already set by class

  // Nav + stats
  updateNav();
  updateStats();
}

// ── Select an option ─────────────────────────────────────────
function selectOption(value, clickedLabel) {
  answers[current] = value;
  // Update visual state
  optsCont.querySelectorAll('.option-label').forEach(l => l.classList.remove('selected'));
  clickedLabel.classList.add('selected');
  updateNav();
  updateStats();
}

// ── Navigate to question ──────────────────────────────────────
function goTo(index) {
  current = index;
  render();
}

// ── Timer ─────────────────────────────────────────────────────
function startTimer() {
  timerInterval = setInterval(() => {
    timerSeconds--;
    const min = Math.floor(timerSeconds / 60);
    const sec = timerSeconds % 60;
    timerDisplay.textContent = `${min}:${sec < 10 ? '0' + sec : sec}`;

    timerPill.className = 'timer-pill';
    if (timerSeconds <= 60 && timerSeconds > 10) timerPill.classList.add('warn');
    if (timerSeconds <= 10) timerPill.classList.add('danger');

    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      submitExam(true);  // auto-submit
    }
  }, 1000);
}

// ── Mark for review toggle ────────────────────────────────────
reviewBtn.addEventListener('click', () => {
  flagged[current] = !flagged[current];
  reviewBtn.className = 'btn-review' + (flagged[current] ? ' flagged' : '');
  updateNav();
  updateStats();
});

// ── Prev / Next ───────────────────────────────────────────────
prevBtn.addEventListener('click', () => { if (current > 0) goTo(current - 1); });
nextBtn.addEventListener('click', () => { if (current < questions.length - 1) goTo(current + 1); });

// ── Submit flow ───────────────────────────────────────────────
submitBtn.addEventListener('click', openModal);
$('cancelSubmit').addEventListener('click', closeModal);
$('confirmSubmit').addEventListener('click', () => submitExam(false));

// Close modal on overlay click
confirmModal.addEventListener('click', e => { if (e.target === confirmModal) closeModal(); });

function openModal() {
  const answered = answers.filter(Boolean).length;
  const unanswered = questions.length - answered;
  const reviews = flagged.filter(Boolean).length;
  $('mAnswered').textContent = answered;
  $('mUnanswered').textContent = unanswered;
  $('mReview').textContent = reviews;
  confirmModal.classList.add('show');
}
function closeModal() {
  confirmModal.classList.remove('show');
}

// ── Core submission ───────────────────────────────────────────
function submitExam(autoSubmit) {
  clearInterval(timerInterval);
  closeModal();

  // Score
  let score = 0;
  const breakdown = questions.map((q, i) => {
    const correct = q.answer === answers[i];
    if (correct) score++;
    return {
      question: q.q,
      category: q.category,
      chosen: answers[i] || null,
      correct: q.answer,
      isCorrect: correct,
      flagged: flagged[i]
    };
  });

  // Duration
  const durationSec = Math.round((Date.now() - examStartTime) / 1000);

  // Full attempt object
  const attempt = {
    timestamp: new Date().toISOString(),
    score: Math.round((score / questions.length) * 100),   // percentage
    rawScore: score,
    total: questions.length,
    durationSec,
    autoSubmit,
    breakdown
  };

  // Save to per-user results array
  const rawSession = localStorage.getItem('exampro_session') || sessionStorage.getItem('exampro_session');
  const session = rawSession ? JSON.parse(rawSession) : null;
  const key = 'exampro_results_' + (session ? session.email : 'guest');
  const results = JSON.parse(localStorage.getItem(key) || '[]');
  results.push(attempt);
  localStorage.setItem(key, JSON.stringify(results));

  // Also save quick stats for result page to read easily
  localStorage.setItem('exampro_last_attempt', JSON.stringify(attempt));

  // Block back-navigation to exam
  sessionStorage.setItem('exampro_submitted', 'yes');

  window.location.href = 'result.html';
}

// ── Ripple on primary buttons ─────────────────────────────────
[submitBtn, $('confirmSubmit'), nextBtn, prevBtn].forEach(btn => {
  if (!btn) return;
  btn.addEventListener('click', function (e) {
    const r = document.createElement('span');
    r.className = 'ripple';
    const rect = this.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px`;
    this.appendChild(r);
    setTimeout(() => r.remove(), 600);
  });
});

// ── Init ──────────────────────────────────────────────────────
buildNavGrid();
render();
startTimer();