import { api } from '../api.js';
import { ensureMeta, isAuthed } from '../state.js';
import { esc, fmt, icon, timeAgo, openDeathModal, actName, emptyState, debounce, ownerAvatar } from '../ui.js';

const SHOWN_LIMIT = 100;

function summaryCard(iconName, value, label, sub) {
  return `<article class="stat-card panel reveal">
    <div class="stat-icon">${icon(iconName)}</div>
    <div class="stat-value">${esc(value)}</div>
    <div class="stat-label">${esc(label)}</div>
    <div class="stat-sub">${sub}</div>
  </article>`;
}

function ownerCell(item) {
  if (!item.owner) {
    return '<span class="owner-cell owner-cell--empty">неизвестный изгнанник</span>';
  }
  return `<span class="owner-cell">${ownerAvatar(item)} ${esc(item.owner)}</span>`;
}

function ladderRow(item) {
  const initial = item.character.trim().charAt(0) || '?';
  const top = item.rank <= 3 ? ` is-top ladder-rank--${item.rank}` : '';
  return `<tr class="${item.rank <= 3 ? 'is-top' : ''}" data-death-id="${esc(item.id)}" tabindex="0" aria-label="Подробнее о персонаже ${esc(item.character)}">
    <td><span class="ladder-rank${top}">${item.rank === 1 ? icon('crown') : ''}${String(item.rank).padStart(2, '0')}</span></td>
    <td>
      <div class="death-char">
        <span class="char-avatar" style="color:${item.classColor}">${esc(initial)}</span>
        <span>
          <span class="char-name">${esc(item.character)}</span>
          <span class="char-class">${esc(item.className)}</span>
        </span>
      </div>
    </td>
    <td>${ownerCell(item)}</td>
    <td><span class="level-pill level-pill--lg">${esc(item.level)}<small>ур.</small></span></td>
    <td><div class="cell-location"><b>${esc(item.location)}</b><span>${esc(actName(item.act))}</span></div></td>
    <td><span class="cell-killer">${esc(item.killer)}</span></td>
    <td><span class="cell-time">${esc(timeAgo(item.lastSeen))}</span></td>
  </tr>`;
}

function ladderTable(items) {
  return `<div class="table-wrap">
    <table class="death-table ladder-table">
      <thead>
        <tr>
          <th>Место</th>
          <th>Персонаж</th>
          <th>Владелец</th>
          <th>Ур.</th>
          <th>Где погиб</th>
          <th>Убийца</th>
          <th>Активность</th>
        </tr>
      </thead>
      <tbody>${items.map(ladderRow).join('')}</tbody>
    </table>
  </div>`;
}

export async function ladderView() {
  const [data, meta] = await Promise.all([api.ladder(), ensureMeta()]);
  const items = data.items || [];
  const top = items[0] || null;
  const ctaHref = isAuthed() ? '#/account' : '#/register';

  const html = `
    <header class="page-head">
      <div class="container page-head-inner">
        <div>
          <div class="breadcrumb"><a href="#/">Главная</a><span class="sep">/</span><span class="current">Ладдер</span></div>
          <div class="eyebrow eyebrow--both" style="margin-top:14px">Рейтинг · сильнейшие изгнанники</div>
          <h1>Ладдер <em>персонажей</em></h1>
          <p>Персонажи отсортированы по максимальному уровню, на котором они отмечены в летописи. Чем выше уровень — тем выше место. Владелец каждого персонажа привязан к аккаунту сайта.</p>
        </div>
        <div class="page-actions">
          <a class="btn btn-primary" href="${ctaHref}">${icon('plus')} Записать смерть</a>
          <a class="btn btn-ghost" href="#/stats">${icon('skull')} Статистика</a>
        </div>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <div class="summary-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">
          ${summaryCard('crown', fmt(data.total || 0), 'персонажей', 'в глобальном ладдере')}
          ${summaryCard('shield', top ? fmt(top.level) : '—', 'максимальный уровень', top ? esc(top.character) : 'пока нет записей')}
          ${summaryCard('user', fmt(data.owners || 0), 'владельцев', 'аккаунтов с персонажами')}
          ${summaryCard('skull', fmt(items.reduce((sum, item) => sum + (item.deaths || 0), 0)), 'записей о смертях', 'учтено в рейтинге')}
        </div>

        <article class="panel ornate reveal">
          <div class="panel-head">
            <div class="panel-title">${icon('crown')} Таблица уровней</div>
            <span class="panel-link" id="ladder-count">Загрузка…</span>
          </div>

          <div class="filter-bar" id="ladder-filters">
            <label class="search-field">
              <span class="sr-only">Поиск по ладдеру</span>
              ${icon('search')}
              <input class="input" type="search" name="q" id="ladder-q" placeholder="Персонаж, владелец или класс…" autocomplete="off" />
            </label>
            <select class="select" name="class" id="ladder-class" aria-label="Класс">
              <option value="">Все классы</option>
              ${meta.classes.map((cls) => `<option value="${cls.id}">${esc(cls.name)}</option>`).join('')}
            </select>
            <button class="btn btn-dark btn-sm" type="button" id="ladder-reset">${icon('close', 'icon--sm')} Сброс</button>
          </div>

          <div id="ladder-results"></div>
          <div class="ladder-foot" id="ladder-foot" hidden></div>
        </article>
      </div>
    </section>
  `;

  return {
    html,
    title: 'Ладдер персонажей',
    mount(root) {
      const results = root.querySelector('#ladder-results');
      const count = root.querySelector('#ladder-count');
      const foot = root.querySelector('#ladder-foot');
      const search = root.querySelector('#ladder-q');
      const cls = root.querySelector('#ladder-class');
      const reset = root.querySelector('#ladder-reset');
      const byId = new Map(items.map((item) => [item.id, item]));

      const render = () => {
        const q = search.value.trim().toLowerCase();
        const filtered = items.filter((item) => {
          if (cls.value && item.classId !== cls.value) return false;
          if (!q) return true;
          return `${item.character} ${item.owner || ''} ${item.className} ${item.location} ${item.killer}`
            .toLowerCase()
            .includes(q);
        });

        count.innerHTML = `Найдено <b>${fmt(filtered.length)}</b> из <b>${fmt(items.length)}</b>`;

        if (!filtered.length) {
          results.innerHTML = emptyState(
            items.length ? 'Персонажей не найдено' : 'Ладдер пока пуст',
            items.length
              ? 'Попробуйте изменить поиск или сбросить фильтр класса.'
              : 'Персонажи появятся здесь после первой записи в летописи.',
            'crown'
          );
          foot.hidden = true;
          return;
        }

        const shown = filtered.slice(0, SHOWN_LIMIT);
        results.innerHTML = ladderTable(shown);
        foot.hidden = filtered.length <= SHOWN_LIMIT;
        foot.innerHTML = foot.hidden
          ? ''
          : `Показаны первые <b>${SHOWN_LIMIT}</b> персонажей. Уточните поиск, чтобы увидеть остальных.`;
      };

      const debouncedRender = debounce(render, 160);

      search.addEventListener('input', debouncedRender);
      cls.addEventListener('change', render);
      reset.addEventListener('click', () => {
        search.value = '';
        cls.value = '';
        render();
      });

      results.addEventListener('click', (event) => {
        const row = event.target.closest('[data-death-id]');
        if (!row) return;
        const item = byId.get(row.dataset.deathId);
        if (item) openDeathModal(item);
      });

      results.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const row = event.target.closest('tr[data-death-id]');
        if (!row) return;
        event.preventDefault();
        const item = byId.get(row.dataset.deathId);
        if (item) openDeathModal(item);
      });

      render();
    }
  };
}
