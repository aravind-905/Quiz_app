const categoryForm = document.getElementById('category-form');
const questionForm = document.getElementById('question-form');
const categorySelect = document.getElementById('question-category');
const API_BASE = 'http://localhost:3000';

async function parseResponse(response) {
  try {
    return await response.json();
  } catch (error) {
    return {};
  }
}

async function verifyAdmin() {
  const response = await fetch(`${API_BASE}/api/me`, { credentials: 'include' });
  const data = await parseResponse(response);

  if (!response.ok || data.is_admin !== true) {
    alert('Admin access required.');
    window.location.href = '/login.html';
    return false;
  }

  return true;
}

async function loadCategories() {
  const response = await fetch(`${API_BASE}/api/categories`, { credentials: 'include' });
  const data = await parseResponse(response);

  if (!response.ok || !Array.isArray(data)) {
    alert('Failed to load categories.');
    return;
  }

  categorySelect.innerHTML = '';
  data.forEach((category) => {
    const option = document.createElement('option');
    option.value = category._id;
    option.textContent = category.name;
    categorySelect.appendChild(option);
  });
}

categoryForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const name = document.getElementById('category-name').value;
  const response = await fetch(`${API_BASE}/api/categories`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  const data = await parseResponse(response);

  if (response.ok) {
    alert('Category created successfully.');
    categoryForm.reset();
    await loadCategories();
  } else {
    alert(data.error || 'Failed to create category.');
  }
});

questionForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    category_id: categorySelect.value,
    question_text: document.getElementById('question-text').value,
    option_a: document.getElementById('option-a').value,
    option_b: document.getElementById('option-b').value,
    option_c: document.getElementById('option-c').value,
    option_d: document.getElementById('option-d').value,
    correct_option: document.getElementById('correct-option').value
  };

  const response = await fetch(`${API_BASE}/api/questions`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await parseResponse(response);

  if (response.ok) {
    alert('Question added successfully.');
    questionForm.reset();
  } else {
    alert(data.error || 'Failed to add question.');
  }
});

async function init() {
  const allowed = await verifyAdmin();
  if (!allowed) {
    return;
  }

  await loadCategories();
}

init();
