import { api } from './api.js';
import { app, ensureMe, setMe } from './state.js';
import { esc, icon, pageLoader, initReveals, animateCounters, toast, closeModal } from './ui.js';
import { initEmbers } from './ambient.js';
import { homeView } from './views/home.js';
import { statsView } from './views/stats.js';
import { ladderView } from './views/ladder.js';
import { wikiView } from './views/wiki.js';
import { bossView } from './views/boss.js';
import { authView } from './views/auth.js';
import { accountView } from './views/account.js';

const routes = [
  { pattern: /^\/?$/, view: homeView, nav: 'home' },
  { pattern: /^\/stats\/?$/, view: statsView, nav: 'stats' },
  { pattern: /^\/ladder\/?$/, view: ladderView, nav: 'ladder' },
  { pattern: /^\/wiki\/?$/, view: wikiView, nav: 'wiki' },
  { pattern: /^\/wiki\/([a-z0-9-]+)\/?$/, view: bossView, nav: 'wiki', keys: ['slug'] },
  { pattern: /^\/login\/?$/, view: authView, nav: null },
  { pattern: /^\/register\/?$/, view: authView, nav: null },
  { pattern: /^\/account\/?$/, view: accountView, nav: null }
];

let cleanup = null;
let navId = 0;

function setActiveNav(nav) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.classList.toggle('is-active', link.dataset.nav === nav);
  });
}

function renderHeader() {
  const holder = document.getElementById('header-actions');
  if (!holder) return;

  if (app.me) {
    holder.innerHTML = `
      <a class="btn btn-primary btn-sm" href="#/account" title="Записать смерть">
        ${icon('plus')}<span class="btn-report-label">Записать смерть</span>
      </a>
      <a class="header-user" href="#/account" title="Личный кабинет">
        <span class="avatar">${esc(app.me.username.charAt(0))}</span>
        <span class="name">${esc(app.me.username)}</span>
        ${icon('chevron')}
      </a>
      <button class="logout-btn" type="button" id="header-logout" aria-label="Выйти" title="Выйти">
        ${icon('logout')}
      </button>
    `;
    holder.querySelector('#header-logout')?.addEventListener('click', async () => {
      try {
        await api.logout();
      } catch {
        // локальный выход всё равно выполняем
      }
      setMe(null);
      toast('Вы вышли из летописи.', 'info');
      if (location.hash.startsWith('#/account')) location.hash = '#/';
      else renderHeader();
    });
  } else {
    holder.innerHTML = `
      <a class="btn btn-primary btn-sm" href="#/register" title="Записать смерть">
        ${icon('plus')}<span class="btn-report-label">Записать смерть</span>
      </a>
      <a class="btn btn-ghost btn-sm" href="#/login">Войти</a>
    `;
  }
}

function errorPage(error) {
  return `<div class="container">
    <div class="error-box panel ornate">
      <div class="eyebrow">Ошибка летописи</div>
      <h1>Страница не отвечает</h1>
      <p>${esc(error?.message || 'Неизвестная ошибка.')}</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-primary" href="#/">${icon('arrow')} На главную</a>
        <button class="btn btn-ghost" type="button" id="retry-route">Повторить</button>
      </div>
    </div>
  </div>`;
}

function notFoundPage() {
  return `<div class="container">
    <div class="error-box panel ornate">
      <div class="eyebrow">404</div>
      <h1>Эта страница потерялась в тумане</h1>
      <p>Возможно, ссылка устарела или летопись ещё не знает о таком месте.</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-primary" href="#/">${icon('arrow')} На главную</a>
        <a class="btn btn-ghost" href="#/stats">${icon('skull')} Статистика</a>
      </div>
    </div>
  </div>`;
}

async function renderRoute() {
  const id = ++navId;
  closeModal();
  if (cleanup) {
    try {
      cleanup();
    } catch {
      // не даём ошибке очистки сломать навигацию
    }
    cleanup = null;
  }

  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, queryString = ''] = raw.split('?');
  const query = new URLSearchParams(queryString);
  const viewEl = document.getElementById('view');
  if (!viewEl) return;

  const route = routes.find((item) => item.pattern.test(path));
  setActiveNav(route?.nav || null);
  document.getElementById('main-nav')?.classList.remove('is-open');
  document.getElementById('nav-toggle')?.setAttribute('aria-expanded', 'false');

  viewEl.innerHTML = pageLoader();
  window.scrollTo({ top: 0, behavior: 'auto' });

  if (!route) {
    viewEl.innerHTML = notFoundPage();
    document.title = 'Страница не найдена — Death Ledger';
    return;
  }

  const match = path.match(route.pattern);
  const params = {};
  (route.keys || []).forEach((key, index) => {
    params[key] = decodeURIComponent(match[index + 1] || '');
  });

  try {
    const result = await route.view({ path, params, query });
    if (id !== navId) return;

    if (result.redirect) {
      window.location.hash = `#${result.redirect}`;
      return;
    }

    viewEl.innerHTML = result.html;
    document.title = result.title ? `${result.title} — Death Ledger` : 'Death Ledger — Path of Exile II';
    let destroy = typeof result.destroy === 'function' ? result.destroy : null;
    if (typeof result.mount === 'function') {
      const returned = result.mount(viewEl);
      if (typeof returned === 'function') destroy = returned;
    }
    const stopReveals = initReveals(viewEl);
    cleanup = () => {
      try {
        destroy?.();
      } finally {
        stopReveals();
      }
    };
    animateCounters(viewEl);
    viewEl.focus({ preventScroll: true });
  } catch (error) {
    if (id !== navId) return;
    console.error('[route]', error);
    viewEl.innerHTML = errorPage(error);
    viewEl.querySelector('#retry-route')?.addEventListener('click', renderRoute);
    document.title = 'Ошибка — Death Ledger';
  }
}

function setupNav() {
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('click', (event) => {
    if (!nav.classList.contains('is-open')) return;
    if (event.target.closest('#site-header')) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  });
}

function setupModal() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.close();
  });
}

window.addEventListener('auth:change', renderHeader);
window.addEventListener('hashchange', renderRoute);

async function boot() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  initEmbers();
  setupNav();
  setupModal();

  await ensureMe();
  renderHeader();
  await renderRoute();
}

boot();
