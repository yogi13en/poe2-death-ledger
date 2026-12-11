const numberFormatter = new Intl.NumberFormat('ru-RU');

export function icon(name, className = '') {
  return `<svg class="icon ${className}" aria-hidden="true"><use href="#i-${name}" /></svg>`;
}

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function fmt(value) {
  return numberFormatter.format(Number(value) || 0);
}

export function fmtDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${date.getFullYear()}, ${hh}:${min}`;
}

export function timeAgo(value) {
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  if (!Number.isFinite(diff) || diff < 0) return 'только что';
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'только что';
  if (min < 60) return `${min} мин назад`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} дн назад`;
  return fmtDate(value).slice(0, 10);
}

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${pad(total % 60)}`;
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Детерминированный арканный сигил босса/трека.
 */
export function sigil(seed, accent = '#c8a96a', className = '') {
  const hash = hashString(String(seed));
  const rng = mulberry32(hash);
  const uid = `sg${hash.toString(36)}${String(seed).replace(/[^a-z0-9]/gi, '').slice(0, 8)}`;
  const gold = '#c8a96a';
  const points = [];
  const spikes = 6 + (hash % 4);
  const outer = 46 + rng() * 3;
  const inner = 20 + rng() * 7;
  for (let i = 0; i < spikes * 2; i += 1) {
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    const radius = i % 2 === 0 ? outer : inner;
    points.push(`${(60 + Math.cos(angle) * radius).toFixed(2)},${(60 + Math.sin(angle) * radius).toFixed(2)}`);
  }

  const runes = [];
  const runeCount = 10;
  for (let i = 0; i < runeCount; i += 1) {
    const angle = (Math.PI * 2 * i) / runeCount + rng() * 0.08;
    const r1 = 51.5;
    const r2 = 55 - rng() * 1.5;
    const x1 = 60 + Math.cos(angle) * r1;
    const y1 = 60 + Math.sin(angle) * r1;
    const x2 = 60 + Math.cos(angle) * r2;
    const y2 = 60 + Math.sin(angle) * r2;
    runes.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`);
  }

  const central =
    hash % 3 === 0
      ? `<path d="M39 60c7-11 35-11 42 0-7 11-35 11-42 0Z" fill="none" stroke="${accent}" stroke-width="1.2"/><circle cx="60" cy="60" r="3.2" fill="${accent}"/>`
      : hash % 3 === 1
        ? `<path d="M60 42 74 60 60 78 46 60Z" fill="none" stroke="${accent}" stroke-width="1.2"/><circle cx="60" cy="60" r="2.6" fill="${accent}"/>`
        : `<path d="M60 44v32M48 52l24 16M72 52 48 68" stroke="${accent}" stroke-width="1.1" opacity=".85"/><circle cx="60" cy="60" r="4" fill="none" stroke="${accent}" stroke-width="1"/>`;

  return `<svg class="${className}" viewBox="0 0 120 120" role="img" aria-hidden="true">
    <defs>
      <radialGradient id="${uid}" cx=".5" cy=".5" r=".55">
        <stop offset="0" stop-color="${accent}" stop-opacity=".28"/>
        <stop offset=".6" stop-color="${accent}" stop-opacity=".07"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="57" fill="url(#${uid})"/>
    <circle cx="60" cy="60" r="56" fill="none" stroke="${gold}" stroke-opacity=".2" stroke-width=".8"/>
    <circle cx="60" cy="60" r="50" fill="none" stroke="${accent}" stroke-opacity=".42" stroke-width=".9" stroke-dasharray="2.5 5.5"/>
    <circle cx="60" cy="60" r="40" fill="none" stroke="${gold}" stroke-opacity=".14" stroke-width=".7"/>
    <polygon points="${points.join(' ')}" fill="${accent}" fill-opacity=".05" stroke="${accent}" stroke-opacity=".42" stroke-width=".9"/>
    <g stroke="${gold}" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round">${runes.join('')}</g>
    <circle cx="60" cy="60" r="17" fill="#0a0907" fill-opacity=".78" stroke="${gold}" stroke-opacity=".32" stroke-width=".9"/>
    ${central}
  </svg>`;
}

/**
 * Набор предустановленных аватарок-сигилов для профиля.
 * id должен совпадать со списком в server.js (avatar whitelist).
 */
export const AVATARS = [
  { id: 'gold', label: 'Золото', seed: 'gold', accent: '#c8a96a' },
  { id: 'ember', label: 'Тлеющий уголь', seed: 'ember', accent: '#c85a3a' },
  { id: 'blood', label: 'Кровь', seed: 'blood', accent: '#c0564e' },
  { id: 'wolf', label: 'Волчий знак', seed: 'wolf', accent: '#8f9a7a' },
  { id: 'filth', label: 'Гниль', seed: 'filth', accent: '#7a9a5a' },
  { id: 'storm', label: 'Гроза', seed: 'storm', accent: '#5aa8c4' },
  { id: 'frost', label: 'Иней', seed: 'frost', accent: '#7fb8c4' },
  { id: 'night', label: 'Ночь', seed: 'night', accent: '#6f7a9a' },
  { id: 'plague', label: 'Мор', seed: 'plague', accent: '#9a8a4a' },
  { id: 'iron', label: 'Сталь', seed: 'iron', accent: '#98a0ad' },
  { id: 'thorn', label: 'Шипы', seed: 'thorn', accent: '#7fa85a' },
  { id: 'void', label: 'Бездна', seed: 'void', accent: '#9a72c4' }
];

const AVATAR_BY_ID = new Map(AVATARS.map((avatar) => [avatar.id, avatar]));

export function avatarFor(user, className = 'avatar') {
  if (user?.avatarFile) {
    return `<span class="${className} avatar--img"><img src="/avatars/${esc(user.avatarFile)}" alt="${esc(user.username || 'Аватар')}" loading="lazy" /></span>`;
  }
  const preset = user?.avatar ? AVATAR_BY_ID.get(user.avatar) : null;
  if (preset) {
    return `<span class="${className} avatar--sigil" aria-hidden="false">${sigil(preset.seed, preset.accent, 'avatar-glyph')}</span>`;
  }
  return `<span class="${className}">${esc((user?.username || '?').charAt(0))}</span>`;
}

/**
 * Публичный аватар владельца записи (показывается в ленте, ладдере, архиве, карточке).
 */
export function ownerAvatar(death, className = 'owner-avatar') {
  if (!death?.owner) return '';
  return avatarFor(
    { username: death.owner, avatar: death.ownerAvatar, avatarFile: death.ownerAvatarFile },
    className
  );
}

const CLASS_ICONS = {
  warrior: '/img/classes/warrior.png',
  ranger: '/img/classes/ranger.png',
  witch: '/img/classes/witch.png',
  sorceress: '/img/classes/sorceress.png',
  monk: '/img/classes/monk.png',
  mercenary: '/img/classes/mercenary.png',
  huntress: '/img/classes/huntress.png',
  druid: '/img/classes/druid.png'
};

export function classIcon(classId) {
  return CLASS_ICONS[classId] || null;
}

/**
 * Аватарка персонажа по классу: официальная иконка класса или буква имени.
 */
export function classAvatar(death, className = 'char-avatar') {
  const icon = classIcon(death?.classId);
  if (icon) {
    return `<span class="${className} char-avatar--class" title="${esc(death?.className || '')}"><img src="${icon}" alt="${esc(death?.className || '')}" loading="lazy" /></span>`;
  }
  const initial = String(death?.character || '?').trim().charAt(0) || '?';
  return `<span class="${className}" style="color:${death?.classColor || '#c8b79b'}">${esc(initial)}</span>`;
}

export function skulls(level, className = '') {
  const total = 5;
  let html = '';
  for (let i = 0; i < total; i += 1) {
    html += icon('skull', `${i < level ? 'is-on' : ''} ${className}`.trim());
  }
  return html;
}

export function dangerDots(level) {
  let html = '<span class="danger" title="Опасность атаки">';
  for (let i = 0; i < 3; i += 1) html += `<i class="${i < level ? 'is-on' : ''}"></i>`;
  html += '</span>';
  return html;
}

export function toast(message, type = 'info', timeout = 4200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  const iconName = type === 'error' ? 'warn' : type === 'success' ? 'check' : 'spark';
  el.innerHTML = `${icon(iconName)}<div>${esc(message)}</div>`;
  root.append(el);
  while (root.children.length > 3) root.firstElementChild.remove();
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 280);
  }, timeout);
}

export function openModal(html) {
  const modal = document.getElementById('modal');
  const card = document.getElementById('modal-card');
  if (!modal || !card) return;
  card.innerHTML = html;
  if (modal.open) modal.close();
  modal.showModal();
  modal.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => modal.close());
  });
}

export function closeModal() {
  const modal = document.getElementById('modal');
  if (modal?.open) modal.close();
}

export function openDeathModal(death) {
  const classColor = death.classColor || '#c8b79b';
  const causeColor = death.causeColor || '#c8b79b';
  const bossLink = death.bossSlug
    ? `<a class="btn btn-ghost btn-sm" href="#/wiki/${esc(death.bossSlug)}" data-close-modal>${icon('shield')} Досье босса</a>`
    : '';
  openModal(`
    <div class="modal-head">
      <div>
        <div class="eyebrow">${icon('skull')} Запись летописи</div>
        <h2>${esc(death.character)}</h2>
        <div class="hero-note" style="margin-top:6px">
          <span style="color:${classColor}">◆</span> ${esc(death.className)} · ${esc(death.level)} уровень
          ${death.reported ? '<span class="badge badge--muted" style="margin-left:8px">добавлено вручную</span>' : ''}
        </div>
      </div>
      <button class="modal-close" type="button" data-close-modal aria-label="Закрыть">${icon('close')}</button>
    </div>
    <div class="modal-body">
      <div class="death-detail-grid">
        <div class="detail-item">
          <div class="detail-label">Место смерти</div>
          <div class="detail-value">${esc(death.location)}</div>
          <div class="detail-label" style="margin-top:4px">Акт ${esc(death.act)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Причина</div>
          <div class="detail-value detail-cause"><span style="color:${causeColor}">◆</span> ${esc(death.cause)}</div>
          <div class="detail-label" style="margin-top:4px">${esc(death.causeLabel)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Источник смерти</div>
          <div class="detail-value">${esc(death.killer)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Владелец персонажа</div>
          <div class="detail-value">${death.owner ? `${ownerAvatar(death, 'owner-avatar owner-avatar--lg')} ${esc(death.owner)}` : 'Неизвестный изгнанник'}</div>
          <div class="detail-label" style="margin-top:4px">${death.owner ? 'привязан к аккаунту' : 'запись без аккаунта'}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Когда</div>
          <div class="detail-value">${esc(fmtDate(death.createdAt))}</div>
          <div class="detail-label" style="margin-top:4px">${esc(timeAgo(death.createdAt))}</div>
        </div>
        ${
          death.note
            ? `<div class="detail-item full"><div class="detail-label">Последняя мысль</div><div class="detail-value note">«${esc(death.note)}»</div></div>`
            : ''
        }
      </div>
    </div>
    <div class="modal-foot">
      ${bossLink}
      <button class="btn btn-dark btn-sm" type="button" data-close-modal>Закрыть</button>
    </div>
  `);
}

export function pageLoader(label = 'Открываем летопись') {
  return `<div class="loader">
    <div class="loader-sigil">${sigil('loader', '#c8a96a')}</div>
    <span>${esc(label)}</span>
  </div>`;
}

export function emptyState(title, text, iconName = 'skull') {
  return `<div class="empty-state">${icon(iconName)}<h3>${esc(title)}</h3><p>${esc(text)}</p></div>`;
}

export function initReveals(root) {
  const elements = [...root.querySelectorAll('.reveal')];
  if (!elements.length) return () => {};
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  elements.forEach((el) => observer.observe(el));
  return () => observer.disconnect();
}

export function animateCounters(root) {
  const elements = [...root.querySelectorAll('[data-count]')];
  if (!elements.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const el of elements) {
    const target = Number(el.dataset.count) || 0;
    if (reduce) {
      el.textContent = fmt(target);
      continue;
    }
    const duration = 1100;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = fmt(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

export function actName(act) {
  return { 1: 'Акт I', 2: 'Акт II', 3: 'Акт III', 4: 'Акт IV', 5: 'Атлас' }[act] || `Акт ${act}`;
}

export function classById(classes, id) {
  return classes?.find((cls) => cls.id === id) || { name: id, color: '#c8b79b' };
}

export function formatPercent(value) {
  return `${(Math.round((Number(value) || 0) * 10) / 10).toLocaleString('ru-RU')}%`;
}

export function debounce(fn, delay = 260) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
