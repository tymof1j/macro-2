const app = document.getElementById('app');

const state = {
  bank: [],
  mode: null,
  sessionQuestions: [],
  currentIndex: 0,
  answers: [],
  selectedOptionId: null,
  status: 'loading'
};

const MODE_LABELS = {
  random13: 'Random 13',
  all: 'All Questions'
};

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAnsweredCount() {
  return state.answers.length;
}

function getCorrectCount() {
  return state.answers.reduce((sum, answer) => sum + answer.isCorrect, 0);
}

function getIncorrectAnswers() {
  const byId = new Map(state.sessionQuestions.map((question) => [question.id, question]));
  return state.answers
    .filter((answer) => answer.isCorrect === 0)
    .map((answer) => ({
      answer,
      question: byId.get(answer.questionId)
    }))
    .filter((item) => item.question);
}

function startSession(mode) {
  const shuffled = shuffle(state.bank);
  state.mode = mode;
  state.sessionQuestions = mode === 'random13' ? shuffled.slice(0, 13) : shuffled;
  state.currentIndex = 0;
  state.answers = [];
  state.selectedOptionId = null;
  state.status = 'in_progress';
  render();
}

function endSession() {
  state.status = 'summary';
  state.selectedOptionId = null;
  render();
}

function submitAnswer() {
  const question = state.sessionQuestions[state.currentIndex];
  if (!question || !state.selectedOptionId) {
    return;
  }

  state.answers.push({
    questionId: question.id,
    selectedOptionId: state.selectedOptionId,
    isCorrect: state.selectedOptionId === question.correctOptionId ? 1 : 0
  });

  state.selectedOptionId = null;
  state.currentIndex += 1;

  if (state.currentIndex >= state.sessionQuestions.length) {
    endSession();
    return;
  }

  render();
}

function renderHome() {
  app.innerHTML = `
    <section class="card hero">
      <p class="eyebrow">Macro 2</p>
      <div class="hero-grid">
        <div>
          <h1>Macro Quiz Bank</h1>
          <p class="subtitle">Client-side practice from the verified screenshot bank. Pick a mode and every run reshuffles question order.</p>
        </div>
        <div class="stats-grid">
          <div class="stat">
            <span class="stat-label">Bank Size</span>
            <span class="stat-value">${state.bank.length} questions</span>
          </div>
          <div class="stat">
            <span class="stat-label">Session Flow</span>
            <span class="stat-value">One question at a time</span>
          </div>
        </div>
        <div class="mode-grid">
          <button class="mode-button" type="button" data-action="start-random13">
            <span class="mode-button-title">Random 13</span>
            <span class="mode-button-text">Shuffle the full bank, then take 13 questions.</span>
          </button>
          <button class="mode-button" type="button" data-action="start-all">
            <span class="mode-button-title">All Questions</span>
            <span class="mode-button-text">Run through the full bank in a fresh random order.</span>
          </button>
        </div>
        <p class="meta-note">Order is randomized each run. Results reset when a new session starts.</p>
      </div>
    </section>
  `;
}

function renderQuiz() {
  const question = state.sessionQuestions[state.currentIndex];
  const total = state.sessionQuestions.length;
  const optionMarkup = question.options
    .map((option) => {
      const isSelected = option.id === state.selectedOptionId;
      return `
        <button
          class="option-button${isSelected ? ' is-selected' : ''}"
          type="button"
          data-action="select-option"
          data-option-id="${option.id}"
        >
          <span class="option-marker">${option.id}</span>
          <span>${escapeHtml(option.text)}</span>
        </button>
      `;
    })
    .join('');

  app.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div>
          <p class="eyebrow">${MODE_LABELS[state.mode]}</p>
          <div class="progress-pill">Question ${state.currentIndex + 1} of ${total}</div>
        </div>
        <button class="button button-danger" type="button" data-action="end-session">End Session</button>
      </div>
    </section>

    <section class="card quiz-card">
      <h2>${escapeHtml(question.prompt)}</h2>
      <div class="answer-list">${optionMarkup}</div>
      <div class="action-row">
        <button class="button button-primary" type="button" data-action="submit-answer" ${state.selectedOptionId ? '' : 'disabled'}>
          Submit Answer
        </button>
      </div>
    </section>
  `;
}

function renderSummary() {
  const answeredCount = getAnsweredCount();
  const correctCount = getCorrectCount();
  const incorrectAnswers = getIncorrectAnswers();

  const reviewMarkup = incorrectAnswers
    .map(({ answer, question }) => {
      const answerMarkup = question.options
        .map((option) => {
          const isSelected = option.id === answer.selectedOptionId;
          const isCorrect = option.id === question.correctOptionId;
          const meta = [];

          if (isSelected) meta.push('<strong>Your answer</strong>');
          if (isCorrect) meta.push('<strong>Correct answer</strong>');

          return `
            <div class="review-answer${isSelected ? ' is-selected' : ''}${isCorrect ? ' is-correct' : ''}">
              <div><strong>[${option.id}]</strong> ${escapeHtml(option.text)}</div>
              ${meta.length ? `<div class="review-answer-meta">${meta.join(' · ')}</div>` : ''}
            </div>
          `;
        })
        .join('');

      return `
        <section class="card review-card">
          <p class="eyebrow">${escapeHtml(question.id)}</p>
          <h3>${escapeHtml(question.prompt)}</h3>
          <div class="review-answer-list">${answerMarkup}</div>
          <div class="explanation-box">
            <strong>Explanation</strong>
            <p>${escapeHtml(question.explanation)}</p>
          </div>
        </section>
      `;
    })
    .join('');

  const summaryMessage =
    answeredCount === 0
      ? '<div class="empty-state"><p class="summary-note">No questions were answered.</p></div>'
      : incorrectAnswers.length === 0
        ? '<div class="empty-state"><p class="summary-note">No incorrect answers this session.</p></div>'
        : '';

  app.innerHTML = `
    <section class="card hero">
      <div class="summary-grid">
        <div>
          <p class="eyebrow">${MODE_LABELS[state.mode] ?? 'Session Summary'}</p>
          <h1>Session Summary</h1>
          <p class="subtitle">Answered ${answeredCount} question${answeredCount === 1 ? '' : 's'}.</p>
        </div>
        <div class="summary-metrics">
          <div class="stat">
            <span class="stat-label">Score</span>
            <span class="metric-value">Score: ${correctCount} / ${answeredCount}</span>
          </div>
          <button class="button button-primary" type="button" data-action="start-new-session">Start New Session</button>
        </div>
      </div>
    </section>
    ${summaryMessage}
    ${reviewMarkup}
  `;
}

function renderError(message) {
  app.innerHTML = `
    <section class="card error-card">
      <p class="eyebrow">Load Error</p>
      <h1>Question bank unavailable</h1>
      <p class="error-text">${escapeHtml(message)}</p>
    </section>
  `;
}

function render() {
  if (state.status === 'home') {
    renderHome();
    return;
  }

  if (state.status === 'in_progress') {
    renderQuiz();
    return;
  }

  if (state.status === 'summary') {
    renderSummary();
  }
}

app.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) {
    return;
  }

  const { action } = button.dataset;

  if (action === 'start-random13') {
    startSession('random13');
    return;
  }

  if (action === 'start-all') {
    startSession('all');
    return;
  }

  if (action === 'select-option') {
    state.selectedOptionId = button.dataset.optionId;
    render();
    return;
  }

  if (action === 'submit-answer') {
    submitAnswer();
    return;
  }

  if (action === 'end-session') {
    endSession();
    return;
  }

  if (action === 'start-new-session') {
    state.mode = null;
    state.sessionQuestions = [];
    state.currentIndex = 0;
    state.answers = [];
    state.selectedOptionId = null;
    state.status = 'home';
    render();
  }
});

async function init() {
  try {
    const response = await fetch('./data/questions.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    state.bank = await response.json();
    state.status = 'home';
    render();
  } catch (error) {
    renderError(error instanceof Error ? error.message : 'Unknown error');
  }
}

init();
