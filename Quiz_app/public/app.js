const authStatus = document.getElementById('auth-status');
const quizSection = document.getElementById('quiz-section');
const categoriesContainer = document.getElementById('categories-container');
const questionsContainer = document.getElementById('questions-container');
const quizForm = document.getElementById('quiz-form');
const quizTimer = document.getElementById('quiz-timer');
const quizResult = document.getElementById('quiz-result');
const scoreText = document.getElementById('score-text');
const API_BASE = 'http://localhost:3000';

let currentQuestions = [];
let timerInterval = null;
let timeRemaining = 300;

async function parseResponse(response) {
  try {
    return await response.json();
  } catch (error) {
    return {};
  }
}

async function checkCurrentUser() {
  const response = await fetch(`${API_BASE}/api/me`, { credentials: 'include' });
  const data = await parseResponse(response);

  if (response.ok) {
    authStatus.textContent = `Logged in as ${data.username}`;
    quizSection.style.display = 'block';
    quizResult.style.display = 'none';
    await loadCategories();
  } else {
    window.location.href = '/login.html';
  }
}

function renderTimer() {
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const minuteText = String(minutes).padStart(2, '0');
  const secondText = String(seconds).padStart(2, '0');
  quizTimer.textContent = `${minuteText}:${secondText}`;
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startTimer() {
  stopTimer();
  timeRemaining = 300;
  renderTimer();

  timerInterval = setInterval(async () => {
    timeRemaining -= 1;
    renderTimer();

    if (timeRemaining <= 0) {
      stopTimer();
      await submitQuiz();
    }
  }, 1000);
}

async function loadCategories() {
  const response = await fetch(`${API_BASE}/api/categories`, { credentials: 'include' });
  const data = await parseResponse(response);

  categoriesContainer.innerHTML = '';

  if (!response.ok || !Array.isArray(data)) {
    categoriesContainer.textContent = 'Failed to load categories.';
    return;
  }

  data.forEach((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = category.name;
    button.addEventListener('click', () => {
      loadQuestionsByCategory(category._id);
    });
    categoriesContainer.appendChild(button);
  });
}

function renderQuestions(questions) {
  questionsContainer.innerHTML = '';

  if (!questions.length) {
    questionsContainer.textContent = 'No questions found for this category.';
    return;
  }

  questions.forEach((question, index) => {
    const wrapper = document.createElement('div');
    const title = document.createElement('p');
    title.textContent = `${index + 1}. ${question.question_text}`;
    wrapper.appendChild(title);

    const options = [
      { key: 'option_a', label: question.option_a },
      { key: 'option_b', label: question.option_b },
      { key: 'option_c', label: question.option_c },
      { key: 'option_d', label: question.option_d }
    ];

    options.forEach((option) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `question_${question._id}`;
      input.value = option.key;

      label.appendChild(input);
      label.append(` ${option.label}`);
      wrapper.appendChild(label);
      wrapper.appendChild(document.createElement('br'));
    });

    questionsContainer.appendChild(wrapper);
  });
}

async function loadQuestionsByCategory(categoryId) {
  const response = await fetch(`${API_BASE}/api/questions/${categoryId}`, { credentials: 'include' });
  const data = await parseResponse(response);

  if (!response.ok || !Array.isArray(data)) {
    questionsContainer.textContent = 'Failed to load questions.';
    return;
  }

  currentQuestions = data;
  renderQuestions(currentQuestions);
  startTimer();
}

function buildSubmissionPayload() {
  return currentQuestions.map((question) => {
    const selectedInput = document.querySelector(
      `input[name="question_${question._id}"]:checked`
    );

    return {
      questionId: question._id,
      selectedOption: selectedInput ? selectedInput.value : null
    };
  });
}

async function submitQuiz() {
  if (!currentQuestions.length) {
    alert('Please select a category and answer questions first.');
    return;
  }

  const submissions = buildSubmissionPayload();
  const response = await fetch(`${API_BASE}/api/submit-quiz`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(submissions)
  });
  const data = await parseResponse(response);

  if (response.ok) {
    stopTimer();
    quizSection.style.display = 'none';
    scoreText.textContent = `Your final score is ${data.score} out of ${currentQuestions.length}.`;
    quizResult.style.display = 'block';
  } else {
    alert(data.error || 'Failed to submit quiz.');
  }
}

quizForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await submitQuiz();
});

renderTimer();

checkCurrentUser();
