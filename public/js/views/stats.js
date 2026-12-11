import { api } from '../api.js';
import { app, ensureMeta, loadBosses, isAuthed } from '../state.js';
import {
  esc,
  fmt,
  icon,
  timeAgo,
  sigil,
  openDeathModal,
  actName,
  debounce,
  emptyState,
  ownerAvatar,
  classAvatar
} from '../ui.js';

function summaryCard(iconName, value, label, sub, count = true) {
  return `<article class="stat-card panel reveal">
    <div class="stat-icon">${icon(iconName)}</div>
    <div class="stat-value">${count ? `<span data-count="${value}">0</span>` : esc(value)}</div>
    <div class="stat-label">${esc(label)}</div>
    <div class="stat-sub">${sub}</div>
  </article>`;
}

function timelineChart(timeline) {
  const W = 820;
  const H = 236;
  const pad = { l: 16, r: 20, t: 18, b: 34 };
  const counts = timeline.map((item) => item.count);
  const max = Math.max(...counts, 1);
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const step = timeline.length > 1 ? innerW / (timeline.length - 1) : innerW;
  const points = timeline.map((item, index) => ({
    x: pad.l + index * step,
    y: pad.t + (1 - item.count / max) * innerH,
    ...item
  }));
  const line = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ');
  const area = `${line} L${points[points.length - 1].x.toFixed(1)} ${H - pad.b} L${points[0].x.toFixed(1)} ${H - pad.b} Z`;

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const y = pad.t + ratio * innerH;
      const value = Math.round(max * (1 - ratio));
      return `<line class="grid-line" x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" />
        <text class="axis-label" x="${W - pad.r}" y="${y - 4}" text-anchor="end">${value}</text>`;
    })
    .join('');

  const labels = points
    .map((point, index) =>
      index % 2 === 0 || index === points.length - 1
        ? `<text class="axis-label" x="${point.x}" y="${H - 10}" text-anchor="middle">${esc(point.label)}</text>`
        : ''
    )
    .join('');

  const dots = points
    .map(
      (point, index) =>
        `<circle class="dot ${index === points.length - 1 ? 'dot--last' : ''}" cx="${point.x}" cy="${point.y}" r="${index === points.length - 1 ? 4 : 2.6}">
          <title>${esc(point.label)} — ${point.count} смертей</title>
        </circle>`
    )
    .join('');

  return `<svg class="timeline-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="График смертей за последние 14 дней">
    <defs>
      <linearGradient id="timelineGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#c8a96a" stop-opacity=".3" />
        <stop offset=".7" stop-color="#c8a96a" stop-opacity=".04" />
        <stop offset="1" stop-color="#c8a96a" stop-opacity="0" />
      </linearGradient>
    </defs>
    ${grid}
    <path class="area" d="${area}" />
    <path class="line" d="${line}" />
    ${dots}
    ${labels}
  </svg>`;
}

function donutStyle(byCause) {
  const total = byCause.reduce((sum, item) => sum + item.count, 0);
  if (!total) return 'conic-gradient(rgba(255,255,255,.08) 0 100%)';
  let acc = 0;
  const stops = byCause
    .filter((item) => item.count > 0)
    .map((item) => {
      const start = acc;
      acc += (item.count / total) * 100;
      return `${item.color} ${start.toFixed(2)}% ${acc.toFixed(2)}%`;
    });
  return `conic-gradient(${stops.join(', ')})`;
}

function legendRow(cause) {
  return `<div class="legend-row">
    <span class="legend-dot" style="--dot:${cause.color}"></span>
    <span class="legend-name">${esc(cause.label)}</span>
    <span class="legend-count">${fmt(cause.count)}</span>
    <span class="legend-share">${cause.share}%</span>
  </div>`;
}

function killerRows(killers, bosses) {
  if (!killers.length) return emptyState('Пока нет данных', 'Добавьте первую запись, чтобы увидеть рейтинг убийц.', 'crown');
  const max = killers[0]?.count || 1;
  return killers
    .slice(0, 8)
    .map((item, index) => {
      const accent = bosses.find((boss) => boss.name === item.name)?.accent || '#9a5a4a';
      const width = Math.max(4, Math.round((item.count / max) * 100));
      return `<div class="killer-row">
        <span class="killer-rank">${String(index + 1).padStart(2, '0')}</span>
        <span class="killer-sigil">${sigil(item.name, accent)}</span>
        <span class="killer-info">
          <span class="killer-top">
            ${
              item.bossSlug
                ? `<a class="killer-name" href="#/wiki/${esc(item.bossSlug)}">${esc(item.name)}</a>`
                : `<span class="killer-name">${esc(item.name)}</span>`
            }
            <span class="killer-type">${esc(item.label || '')}</span>
          </span>
          <span class="bar"><span class="bar-fill bar-fill--blood" data-width="${width}%"></span></span>
        </span>
        <span class="killer-count">${fmt(item.count)}<small>· ${item.share}%</small></span>
      </div>`;
    })
    .join('');
}

function locationRows(locations) {
  if (!locations.length) return emptyState('Пока нет данных', 'География смертей появится после первых записей.', 'pin');
  return locations
    .map(
      (item) => `<div class="loc-row">
        <span class="loc-pin">${icon('pin')}</span>
        <span class="loc-name">${esc(item.name)}<span class="loc-act">${esc(actName(item.act))}</span></span>
        <span class="loc-count">${fmt(item.count)}<small> · ${item.share}%</small></span>
      </div>`
    )
    .join('');
}

function classRows(classes) {
  const max = Math.max(...classes.map((item) => item.count), 1);
  return classes
    .map(
      (item) => `<div class="class-row">
        <span class="class-name"><span class="class-dot" style="--dot:${item.color}"></span>${esc(item.name)}</span>
        <span class="class-track"><span class="class-fill" data-width="${Math.round((item.count / max) * 100)}%" style="--dot:${item.color}"></span></span>
        <span class="class-count"><b>${fmt(item.count)}</b> · ${item.share}%</span>
      </div>`
    )
    .join('');
}

function actRows(acts) {
  const max = Math.max(...acts.map((item) => item.count), 1);
  return acts
    .map(
      (item) => `<div class="class-row" style="grid-template-columns:120px minmax(0,1fr) 48px">
        <span class="class-name"><span class="class-dot" style="--dot:${item.color}"></span>${esc(item.name)}<span style="color:var(--muted);font-weight:400"> · ${esc(item.region)}</span></span>
        <span class="class-track"><span class="class-fill" data-width="${Math.max(2, Math.round((item.count / max) * 100))}%" style="--dot:${item.color}"></span></span>
        <span class="class-count"><b>${fmt(item.count)}</b> · ${item.share}%</span>
      </div>`
    )
    .join('');
}

function deathRow(death) {
  return `<tr data-death-id="${esc(death.id)}" tabindex="0" aria-label="Подробнее о смерти ${esc(death.character)}">
    <td>
      <div class="death-char">
        ${classAvatar(death)}
        <span>
          <span class="char-name">${esc(death.character)}${death.auto ? `<span class="reported-mark" title="Обнаружено автоматически">${icon('spark', 'icon--sm')} авто</span>` : death.reported ? `<span class="reported-mark" title="Добавлено участником">${icon('check', 'icon--sm')} вручную</span>` : ''}</span>
          <span class="char-class">${esc(death.className)}</span>
        </span>
      </div>
    </td>
    <td>${death.owner ? `<span class="owner-cell">${ownerAvatar(death)} ${esc(death.owner)}</span>` : '<span class="owner-cell owner-cell--empty">неизвестный изгнанник</span>'}</td>
    <td><span class="level-pill">${esc(death.level)}<small>ур.</small></span></td>
    <td><div class="cell-location"><b>${esc(death.location)}</b><span>${esc(actName(death.act))}</span></div></td>
    <td><div class="cell-cause"><span class="cause-badge" style="--cause:${death.causeColor}">${esc(death.causeLabel)}</span><b>${esc(death.cause)}</b></div></td>
    <td><span class="cell-killer">${esc(death.killer)}</span></td>
    <td><span class="cell-time">${esc(timeAgo(death.createdAt))}</span></td>
  </tr>`;
}

function pageNumbers(page, pages) {
  const result = [];
  const push = (value) => {
    if (!result.includes(value)) result.push(value);
  };
  push(1);
  for (let i = page - 1; i <= page + 1; i += 1) {
    if (i > 1 && i < pages) push(i);
  }
  if (pages > 1) push(pages);

  let html = '';
  let previous = 0;
  for (const value of result) {
    if (previous && value - previous > 1) html += '<span class="page-info">…</span>';
    html += `<button class="page-btn ${value === page ? 'is-active' : ''}" type="button" data-page="${value}">${value}</button>`;
    previous = value;
  }
  return html;
}

function renderResults(data) {
  if (!data.items.length) {
    return `${emptyState('Смертей не найдено', 'Попробуйте изменить фильтры или сбросить поиск.', 'search')}
      <div class="pagination"><span class="page-info">Всего записей: <b>0</b></span></div>`;
  }
  return `<div class="table-wrap">
    <table class="death-table">
      <thead>
        <tr>
          <th>Персонаж</th>
          <th>Владелец</th>
          <th>Ур.</th>
          <th>Где погиб</th>
          <th>Причина смерти</th>
          <th>Источник</th>
          <th>Когда</th>
        </tr>
      </thead>
      <tbody>${data.items.map(deathRow).join('')}</tbody>
    </table>
  </div>
  <div class="pagination">
    <span class="page-info">Страница <b>${data.page}</b> из <b>${data.pages}</b> · найдено <b>${fmt(data.total)}</b></div>
    <div class="page-buttons">
      <button class="page-btn page-btn--prev" type="button" data-page="${data.page - 1}" ${data.page <= 1 ? 'disabled' : ''} aria-label="Назад">${icon('chevron', 'icon--sm')}</button>
      ${pageNumbers(data.page, data.pages)}
      <button class="page-btn" type="button" data-page="${data.page + 1}" ${data.page >= data.pages ? 'disabled' : ''} aria-label="Вперёд">${icon('chevron', 'icon--sm')}</button>
    </div>
  </div>`;
}

export async function statsView({ query } = {}) {
  const [stats, meta, bosses] = await Promise.all([api.stats(), ensureMeta(), loadBosses()]);
  const initialQuery = query?.get('q') || '';
  app.stats = stats;
  const topBoss = stats.topBoss;
  const pageHref = isAuthed() ? '#/account' : '#/register';

  const html = `
    <header class="page-head">
      <div class="container page-head-inner">
        <div>
          <div class="breadcrumb"><a href="#/">Главная</a><span class="sep">/</span><span class="current">Статистика</span></div>
          <div class="eyebrow eyebrow--both" style="margin-top:14px">Архив смертей · сезон 0.4</div>
          <h1>Статистика <em>смертей</em></h1>
          <p>Каждая запись — чья-то ошибка, жадность или незнание телеграфа. Фильтруйте по акту, причине и классу, чтобы найти слабое место своего билда.</p>
        </div>
        <div class="page-actions">
          <a class="btn btn-primary" href="${pageHref}">${icon('plus')} Записать смерть</a>
          <a class="btn btn-ghost" href="#/wiki">${icon('shield')} Вики боссов</a>
        </div>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <div class="summary-grid">
          ${summaryCard('skull', stats.total, 'всего смертей', 'глобальная летопись')}
          ${summaryCard('clock', stats.today, 'за 24 часа', meta.simulate ? 'живой поток записей' : 'новые записи')}
          ${summaryCard('crown', stats.topBoss?.count || 0, 'у самого опасного', topBoss ? esc(topBoss.name) : 'пока нет данных')}
          ${summaryCard('shield', stats.avgLevel, 'средний уровень', 'павших изгнанников')}
          ${summaryCard('user', stats.uniqueCharacters, 'уникальных имён', `за неделю: ${fmt(stats.week)}`) }
        </div>

        <div class="dash-grid">
          <article class="panel ornate span-8 chart-panel reveal">
            <div class="panel-head">
              <div class="panel-title">${icon('clock')} Динамика смертей · 14 дней</div>
              <span class="panel-link">${fmt(stats.today)} за сутки</span>
            </div>
            <div class="chart-wrap">${timelineChart(stats.timeline)}</div>
            <div class="timeline-legend">
              <span>Пик: <b>${fmt(Math.max(...stats.timeline.map((item) => item.count)))}</b> смертей в день</span>
              <span>Среднее: <b>${Math.round(stats.timeline.reduce((sum, item) => sum + item.count, 0) / stats.timeline.length)}</b> в день</span>
            </div>
          </article>

          <article class="panel ornate span-4 donut-panel reveal">
            <div class="panel-head">
              <div class="panel-title">${icon('skull')} Причины смертей</div>
            </div>
            <div class="donut-wrap">
              <div class="donut" style="background:${donutStyle(stats.byCause)}">
                <div class="donut-center"><b>${fmt(stats.total)}</b><span>смертей</span></div>
              </div>
              <div class="legend">
                ${stats.byCause.map(legendRow).join('')}
              </div>
            </div>
          </article>

          <article class="panel ornate span-6 reveal">
            <div class="panel-head">
              <div class="panel-title">${icon('skull')} Самые смертоносные</div>
              <a class="panel-link" href="#/wiki">Досье →</a>
            </div>
            <div class="killer-list">${killerRows(stats.topKillers, bosses)}</div>
          </article>

          <article class="panel ornate span-6 reveal">
            <div class="panel-head">
              <div class="panel-title">${icon('pin')} Где погибают чаще</div>
              <span class="panel-link">${fmt(stats.byAct.reduce((sum, act) => sum + act.count, 0))} записей</span>
            </div>
            <div class="loc-list">${locationRows(stats.topLocations)}</div>
          </article>

          <article class="panel ornate span-7 reveal">
            <div class="panel-head">
              <div class="panel-title">${icon('user')} Классы персонажей</div>
            </div>
            <div class="panel-body">
              <div class="class-bars">${classRows(stats.byClass)}</div>
            </div>
          </article>

          <article class="panel ornate span-5 reveal">
            <div class="panel-head">
              <div class="panel-title">${icon('crown')} По актам</div>
            </div>
            <div class="panel-body">
              <div class="class-bars">${actRows(stats.byAct)}</div>
            </div>
            <div style="padding:0 24px 20px;color:var(--muted);font-size:10px;line-height:1.6">
              Атлас и эндгейм учитываются отдельно: там умирают чаще, но записей меньше — не все доходят.
            </div>
          </article>

          <article class="panel ornate span-12 reveal">
            <div class="panel-head">
              <div class="panel-title">${icon('skull')} Летопись смертей</div>
              <span class="panel-link" id="updated-badge">обновлено только что</span>
            </div>

            <div class="filter-bar" id="filters">
              <label class="search-field">
                <span class="sr-only">Поиск по летописи</span>
                ${icon('search')}
                <input class="input" type="search" name="q" id="filter-q" value="${esc(initialQuery)}" placeholder="Персонаж, босс, причина или локация…" autocomplete="off" />
              </label>
              <select class="select" name="act" id="filter-act" aria-label="Акт">
                <option value="">Все акты</option>
                ${meta.acts.map((act) => `<option value="${act.id}">${esc(act.name)} · ${esc(act.region)}</option>`).join('')}
              </select>
              <select class="select" name="cause" id="filter-cause" aria-label="Причина">
                <option value="">Все причины</option>
                ${meta.causes.map((cause) => `<option value="${cause.id}">${esc(cause.label)}</option>`).join('')}
              </select>
              <select class="select" name="class" id="filter-class" aria-label="Класс">
                <option value="">Все классы</option>
                ${meta.classes.map((cls) => `<option value="${cls.id}">${esc(cls.name)}</option>`).join('')}
              </select>
              <select class="select" name="sort" id="filter-sort" aria-label="Сортировка">
                <option value="newest">Сначала новые</option>
                <option value="oldest">Сначала старые</option>
                <option value="levelDesc">Уровень ↓</option>
                <option value="levelAsc">Уровень ↑</option>
              </select>
              <button class="btn btn-dark btn-sm" type="button" id="filter-reset">${icon('close', 'icon--sm')} Сброс</button>
              <span class="filter-count" id="death-count">Загрузка…</span>
            </div>

            <div id="deaths-results"></div>
          </article>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    title: 'Статистика смертей',
    mount(root) {
      root.querySelectorAll('.bar-fill[data-width], .class-fill[data-width]').forEach((bar) => {
        const width = bar.dataset.width;
        requestAnimationFrame(() => {
          setTimeout(() => {
            bar.style.width = width;
          }, 100);
        });
      });

      const form = root.querySelector('#filters');
      const results = root.querySelector('#deaths-results');
      const count = root.querySelector('#death-count');
      const updated = root.querySelector('#updated-badge');
      const q = root.querySelector('#filter-q');
      const act = root.querySelector('#filter-act');
      const cause = root.querySelector('#filter-cause');
      const cls = root.querySelector('#filter-class');
      const sort = root.querySelector('#filter-sort');
      const reset = root.querySelector('#filter-reset');

      let currentDeaths = [];
      let page = 1;
      let controller = null;
      let destroyed = false;

      const load = async (nextPage = 1) => {
        page = nextPage;
        if (controller) controller.abort();
        controller = new AbortController();
        results.style.opacity = '0.45';
        results.style.pointerEvents = 'none';
        try {
          const data = await api.deaths(
            {
              q: q.value.trim(),
              act: act.value,
              cause: cause.value,
              class: cls.value,
              sort: sort.value,
              page,
              limit: 12
            },
            controller.signal
          );
          if (destroyed) return;
          currentDeaths = data.items;
          results.innerHTML = renderResults(data);
          count.innerHTML = `Найдено <b>${fmt(data.total)}</b>`;
          updated.textContent = `обновлено ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
          results.style.opacity = '';
          results.style.pointerEvents = '';
        } catch (error) {
          if (error.name === 'AbortError' || destroyed) return;
          results.style.opacity = '';
          results.style.pointerEvents = '';
          results.innerHTML = `<div class="empty-state">${icon('warn')}<h3>Не удалось загрузить летопись</h3><p>${esc(error.message)}</p></div>`;
          count.textContent = 'Ошибка';
        }
      };

      const debouncedLoad = debounce(() => load(1), 320);

      q.addEventListener('input', debouncedLoad);
      act.addEventListener('change', () => load(1));
      cause.addEventListener('change', () => load(1));
      cls.addEventListener('change', () => load(1));
      sort.addEventListener('change', () => load(1));
      reset.addEventListener('click', () => {
        form.querySelectorAll('input, select').forEach((input) => {
          if (input.name === 'sort') input.value = 'newest';
          else input.value = '';
        });
        load(1);
      });

      results.addEventListener('click', (event) => {
        const pageBtn = event.target.closest('[data-page]');
        if (pageBtn) {
          if (pageBtn.disabled) return;
          const next = Number(pageBtn.dataset.page);
          if (next >= 1) {
            load(next);
            results.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          return;
        }
        const row = event.target.closest('[data-death-id]');
        if (row) {
          const death = currentDeaths.find((item) => item.id === row.dataset.deathId);
          if (death) openDeathModal(death);
        }
      });

      results.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const row = event.target.closest('tr[data-death-id]');
        if (!row) return;
        event.preventDefault();
        const death = currentDeaths.find((item) => item.id === row.dataset.deathId);
        if (death) openDeathModal(death);
      });

      load(1);

      return () => {
        destroyed = true;
        if (controller) controller.abort();
      };
    }
  };
}
