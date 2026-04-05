const API_BASE = 'http://localhost:3000';

async function parseResponse(response) {
  try {
    return await response.json();
  } catch (error) {
    return {};
  }
}

async function handleLoginSubmit(event) {
  event.preventDefault();

  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;

  const response = await fetch(`${API_BASE}/api/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  const data = await parseResponse(response);

  if (response.ok) {
    alert('Login successful.');
    window.location.href = '/index.html';
  } else {
    alert(data.error || 'Login failed.');
  }
}

async function handleRegisterSubmit(event) {
  event.preventDefault();

  const username = document.getElementById('register-username').value;
  const password = document.getElementById('register-password').value;

  const response = await fetch(`${API_BASE}/api/register`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  const data = await parseResponse(response);

  if (response.ok) {
    alert('Registration successful. Please log in.');
    window.location.href = '/login.html';
  } else {
    alert(data.error || 'Registration failed.');
  }
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', handleLoginSubmit);
}

const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', handleRegisterSubmit);
}
