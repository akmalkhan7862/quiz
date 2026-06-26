const API = '';  // Same origin

let state = {
  sessionId: null,
  playerName: '',
  questions: [],
  currentIndex: 0,
  answers: {},
  score: 0,
  started: false
};

// ── Helpers ──────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');
}

function fmtTime(s) {
  if (s < 60) return s + 's';
  return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
}

async function api(path, opts = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ── Home Screen ───────────────────────────────
document.getElementById('startBtn').addEventListener('click', startQuiz);
document.getElementById('playerName').addEventListener('keydown', e => {
  if (e.key === 'Enter') startQuiz();
});

async function startQuiz() {
  const name = document.getElementById('playerName').value.trim();
  const errEl = document.getElementById('nameError');
  errEl.textContent = '';

  if (!name) { errEl.textContent = 'Please enter your name first.'; return; }

  try {
    document.getElementById('startBtn').disabled = true;
    document.getElementById('startBtn').textContent = 'Starting…';

    const [sess, qData] = await Promise.all([
      api('/api/start', { method: 'POST', body: JSON.stringify({ name }) }),
      api('/api/questions')
    ]);

    state = {
      sessionId: sess.session_id,
      playerName: name,
      questions: qData.questions,
      currentIndex: 0,
      answers: {},
      score: 0
    };

    showScreen('quiz');
    renderQuestion();
  } catch (err) {
    errEl.textContent = err.message;
  } finally {
    document.getElementById('startBtn').disabled = false;
    document.getElementById('startBtn').textContent = 'Start Quiz →';
  }
}

// ── Quiz Screen ───────────────────────────────
function renderQuestion() {
  const q = state.questions[state.currentIndex];
  const total = state.questions.length;
  const pct = ((state.currentIndex) / total) * 100;

  document.getElementById('qCategory').textContent = q.category;
  document.getElementById('qCounter').textContent = `${state.currentIndex + 1} / ${total}`;
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('questionText').textContent = q.question;
  document.getElementById('liveScore').textContent = state.score;
  document.getElementById('nextBtn').disabled = true;

  const letters = ['A', 'B', 'C', 'D'];
  const grid = document.getElementById('optionsGrid');
  grid.innerHTML = '';

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    btn.addEventListener('click', () => selectAnswer(i, q, btn));
    grid.appendChild(btn);
  });
}

function selectAnswer(idx, q, clickedBtn) {
  const allBtns = document.querySelectorAll('.option-btn');
  allBtns.forEach(b => b.disabled = true);

  const correct = q.answer;
  const isCorrect = idx === correct;

  clickedBtn.classList.add(isCorrect ? 'correct' : 'wrong');
  allBtns[correct].classList.add('correct');

  if (isCorrect) state.score += q.points;
  state.answers[q.id] = idx;

  document.getElementById('liveScore').textContent = state.score;
  document.getElementById('nextBtn').disabled = false;

  const nextBtn = document.getElementById('nextBtn');
  const isLast = state.currentIndex === state.questions.length - 1;
  nextBtn.textContent = isLast ? 'Submit Quiz ✓' : 'Next →';
}

document.getElementById('nextBtn').addEventListener('click', async () => {
  state.currentIndex++;
  if (state.currentIndex < state.questions.length) {
    renderQuestion();
  } else {
    await submitQuiz();
  }
});

async function submitQuiz() {
  document.getElementById('nextBtn').disabled = true;
  document.getElementById('nextBtn').textContent = 'Submitting…';

  try {
    const result = await api('/api/submit', {
      method: 'POST',
      body: JSON.stringify({ session_id: state.sessionId, answers: state.answers })
    });
    showResults(result);
  } catch (err) {
    alert('Error submitting quiz: ' + err.message);
  }
}

// ── Results Screen ────────────────────────────
function showResults(result) {
  showScreen('results');

  document.getElementById('finalScore').textContent = result.score;
  document.getElementById('finalTotal').textContent = '/' + result.total;
  document.getElementById('rPercent').textContent = result.percentage + '%';
  document.getElementById('rTime').textContent = fmtTime(result.time_taken);
  document.getElementById('rRank').textContent = result.rank ? '#' + result.rank : '#–';

  // Title message
  const p = result.percentage;
  let title, sub;
  if (p === 100) { title = '🏆 Perfect Score!'; sub = 'Flawless. Absolutely flawless.'; }
  else if (p >= 80) { title = '🎉 Excellent!'; sub = `${result.score} out of ${result.total} — impressive!`; }
  else if (p >= 60) { title = '👍 Good job!'; sub = `You scored ${result.percentage}%. Keep practicing!`; }
  else if (p >= 40) { title = '📚 Not bad!'; sub = `Room to grow — try again!`; }
  else { title = '💪 Keep Going!'; sub = `Every attempt makes you sharper.`; }

  document.getElementById('resultsTitle').textContent = title;
  document.getElementById('resultsSub').textContent = sub;

  // Ring animation — inject gradient defs
  const svg = document.querySelector('.score-ring svg');
  if (!svg.querySelector('defs')) {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `<linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#5B5FEF"/>
      <stop offset="100%" stop-color="#8B5CF6"/>
    </linearGradient>`;
    svg.prepend(defs);
  }
  const circ = 2 * Math.PI * 52;
  const offset = circ * (1 - p / 100);
  setTimeout(() => {
    document.getElementById('ringFill').style.strokeDashoffset = offset;
  }, 100);

  // Breakdown
  const bd = document.getElementById('resultsBreakdown');
  bd.innerHTML = result.results.map(r => `
    <div class="breakdown-item">
      <div class="bd-icon">${r.is_correct ? '✅' : '❌'}</div>
      <div class="bd-body">
        <div class="bd-q">${r.question}</div>
        <div class="bd-ans">
          ${r.is_correct
            ? `<span class="correct-ans">✓ ${r.your_answer_text}</span>`
            : `<span class="wrong-ans">✗ ${r.your_answer_text}</span> — Correct: <span class="correct-ans">${r.correct_answer_text}</span>`
          }
        </div>
      </div>
      <div class="bd-pts ${r.is_correct ? 'earned' : 'missed'}">${r.is_correct ? '+' + r.points : '0'}</div>
    </div>
  `).join('');
}

document.getElementById('playAgainBtn').addEventListener('click', () => {
  document.getElementById('playerName').value = '';
  document.getElementById('nameError').textContent = '';
  showScreen('home');
});

document.getElementById('viewLeaderboardBtn').addEventListener('click', loadLeaderboard);

// ── Leaderboard ───────────────────────────────
document.getElementById('navLeaderboard').addEventListener('click', loadLeaderboard);
document.getElementById('backHomeBtn').addEventListener('click', () => showScreen('home'));

async function loadLeaderboard() {
  showScreen('leaderboard');
  const table = document.getElementById('lbTable');
  table.innerHTML = '<div class="lb-loading">Loading…</div>';

  try {
    const data = await api('/api/leaderboard');
    const lb = data.leaderboard;

    if (!lb.length) {
      table.innerHTML = '<div class="lb-empty">No entries yet — be the first! 🎯</div>';
      return;
    }

    const medals = ['🥇', '🥈', '🥉'];
    const topClass = ['top1', 'top2', 'top3'];

    table.innerHTML = lb.map((entry, i) => `
      <div class="lb-row ${topClass[i] || ''}">
        <div class="lb-rank">${i < 3 ? medals[i] : (i + 1)}</div>
        <div class="lb-name">${escHtml(entry.name)}</div>
        <div class="lb-pct">${entry.percentage}%</div>
        <div class="lb-time">${fmtTime(entry.time_taken)}</div>
      </div>
    `).join('');
  } catch (err) {
    table.innerHTML = `<div class="lb-empty">Failed to load: ${err.message}</div>`;
  }
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
