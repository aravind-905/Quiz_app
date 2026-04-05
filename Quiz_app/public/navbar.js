(function () {
  const API_BASE = window.location.port === '5500' ? 'http://localhost:3000' : '';

  function createLink(href, text) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = text;
    link.style.marginRight = '12px';
    return link;
  }

  async function parseResponse(response) {
    try {
      return await response.json();
    } catch (error) {
      return {};
    }
  }

  async function buildNavbar() {
    const container = document.getElementById('navbar-container');
    if (!container) {
      return;
    }

    const nav = document.createElement('nav');
    nav.className = 'container card';

    const response = await fetch(`${API_BASE}/api/me`, { credentials: 'include' });
    const user = await parseResponse(response);

    if (!response.ok) {
      nav.appendChild(createLink('/login.html', 'Login'));
      nav.appendChild(createLink('/register.html', 'Register'));
      container.replaceChildren(nav);
      return;
    }

    nav.appendChild(createLink('/index.html', 'Home (Quiz)'));

    if (user.is_admin === true) {
      nav.appendChild(createLink('/admin.html', 'Admin Panel'));
    }

    const logoutLink = createLink('#', 'Logout');
    logoutLink.addEventListener('click', async (event) => {
      event.preventDefault();
      await fetch(`${API_BASE}/api/logout`, {
        method: 'POST',
        credentials: 'include'
      });
      window.location.href = '/login.html';
    });

    nav.appendChild(logoutLink);
    container.replaceChildren(nav);
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildNavbar();
  });
})();
