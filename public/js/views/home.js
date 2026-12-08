import { api } from '../api.js';
import { app, ensureMeta, loadBosses, isAuthed } from '../state.js';
import {
  esc,
  fmt,
  icon,
  timeAgo,
  sigil,
  toast,
  openDeathModal,
  initReveals,
  animateCounters,
  actName,
  emptyState
} from '../ui.js';

function bossAccent(name) {
  return app.bosses?.find((boss) => boss.name === name)?.accent || '#9a5a4a';
}

function feedItem(death) {
  return `<button class="feed-item" type="button" data-death-id="${esc(death.id)}" aria-label="Подробнее о смерти ${esc(death.character)}">
    <span class="feed-avatar">${icon('skull')}</span>
    <span class="feed-body">
      <span class="feed-char">${esc(death.character)} <span class="lvl">${esc(death.level)} ур.</span>${death.owner ? `<span class="feed-owner">${icon('user', 'icon--sm')} ${esc(death.owner)}</span>` : ''}</span>
      <span class="feed-meta"><span style="color:${death.classColor}">◆</span> ${esc(death.location)} <span class="skull">·</span> ${esc(death.cause)}</span>
    </span>
    <span class="feed-time">${esc(timeAgo(death.createdAt))}</span>
  </button>`;
}

function tickerItem(death) {
  return `<span class="ticker-item">
    <span class="ticker-skull">${icon('skull', 'icon--sm')}</span>
    <b>${esc(death.character)}</b>
    <span>${esc(death.level)} ур. · ${esc(death.location)}</span>
    <span class="ticker-dot"></span>
    <span>${esc(death.cause)}</span>
  </span>`;
}

function statCard(iconName, value, label, sub, count = false) {
  return `<article class="stat-card panel reveal">
    <div class="stat-icon">${icon(iconName)}</div>
    <div class="stat-value">${count ? `<span data-count="${value}">0</span>` : esc(value)}</div>
    <div class="stat-label">${esc(label)}</div>
    <div class="stat-sub">${sub}</div>
  </article>`;
}

function killerRow(item, index, max) {
  const accent = bossAccent(item.name);
  const width = max ? Math.max(4, Math.round((item.count / max) * 100)) : 0;
  const name = item.bossSlug
    ? `<a class="killer-name" href="#/wiki/${esc(item.bossSlug)}">${esc(item.name)}</a>`
    : `<span class="killer-name">${esc(item.name)}</span>`;
  return `<div class="killer-row">
    <span class="killer-rank">${String(index + 1).padStart(2, '0')}</span>
    <span class="killer-sigil">${sigil(item.name, accent)}</span>
    <span class="killer-info">
      <span class="killer-top">${name}<span class="killer-type">${esc(item.label || '')}</span></span>
      <span class="bar"><span class="bar-fill bar-fill--blood" data-width="${width}%"></span></span>
    </span>
    <span class="killer-count">${fmt(item.count)}<small>смертей</small></span>
  </div>`;
}

function locationRow(item, index) {
  return `<div class="loc-row">
    <span class="loc-pin">${icon('pin')}</span>
    <span class="loc-name">${esc(item.name)}<span class="loc-act">${esc(actName(item.act))}</span></span>
    <span class="loc-count">${fmt(item.count)}<small> · ${item.share}%</small></span>
  </div>`;
}

export async function homeView() {
  const [stats, , meta] = await Promise.all([api.stats(), loadBosses(), ensureMeta()]);
  app.stats = stats;
  app.statsAt = Date.now();
  const simulate = Boolean(meta.simulate);

  const topBosses = stats.topBosses.length
    ? stats.topBosses
    : stats.topKillers.filter((killer) => killer.causeType === 'boss').slice(0, 5);
  const maxKill = topBosses[0]?.count || stats.topKillers[0]?.count || 1;
  const feedDeaths = stats.recent.slice(0, 6);
  let feedMap = new Map(feedDeaths.map((death) => [death.id, death]));
  const tickerDeaths = stats.recent.slice(0, 10);
  const tickerHalf = tickerDeaths.map(tickerItem).join('');
  const topKillers = stats.topKillers.slice(0, 5);
  const topLocations = stats.topLocations.slice(0, 7);
  const ctaHref = isAuthed() ? '#/account' : '#/register';
  const tickerBlock = tickerDeaths.length
    ? `<div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        ${tickerHalf}
        ${tickerHalf}
      </div>
    </div>`
    : '';

  const html = `
    <section class="hero">
      <div class="hero-bg" aria-hidden="true"></div>
      <div class="hero-veil" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="hero-copy">
          <div class="eyebrow eyebrow--both">Глобальная летопись · Path of Exile 2</div>
          <h1 class="hero-title">
            <span class="line-1">Каждая смерть</span>
            <span class="line-2">заслуживает</span>
            <span class="line-3">имени</span>
          </h1>
          <p class="hero-lead">
            Мы собираем последние вздохи изгнанников со всего мира: <strong>где</strong> оборвался путь,
            <strong>кто</strong> нанёс последний удар и <strong>какая</strong> ошибка стоила жизни.
            Сравнивайте свою смерть с чужой — и учитесь на ней.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/stats">${icon('skull')} Смотреть статистику</a>
            <a class="btn btn-ghost" href="#/wiki">${icon('shield')} Уязвимости боссов</a>
          </div>
          <div class="hero-note">
            ${simulate ? '<span class="live-dot"></span> Летопись пополняется в реальном времени' : 'Архив летописи · записи сообщества'} · ${fmt(stats.total)} записей
          </div>
        </div>

        <aside class="hero-feed panel ornate" aria-label="Последние смерти">
          <div class="panel-head">
            <div class="panel-title">${icon('skull')} Последние смерти</div>
            ${simulate ? '<span class="badge badge--live"><span class="live-dot"></span> live</span>' : '<span class="badge badge--muted">архив</span>'}
          </div>
          <div class="feed-list" id="home-feed">${feedDeaths.length ? feedDeaths.map(feedItem).join('') : emptyState('Пока нет записей', 'Запишите первую смерть — и летопись начнётся с вас.', 'skull')}</div>
          <a class="feed-footer" href="#/stats">Открыть полный архив ${icon('arrow', 'icon--sm')}</a>
        </aside>
      </div>

      <div class="container hero-stats">
        <div class="hero-stat">
          <div class="hero-stat-value"><span data-count="${stats.total}">0</span><small>смертей</small></div>
          <div class="hero-stat-label">${icon('skull')} всего в летописи</div>
        </div>
        <div class="hero-stat">
          <div class="hero-stat-value"><span data-count="${stats.today}">0</span><small>за 24ч</small></div>
          <div class="hero-stat-label">${icon('clock')} новые записи</div>
        </div>
        <div class="hero-stat">
          <div class="hero-stat-value">${stats.topBoss ? esc(stats.topBoss.name.split(',')[0]) : '—'}</div>
          <div class="hero-stat-label">${icon('crown')} самый смертоносный босс · ${fmt(stats.topBoss?.count || 0)}</div>
        </div>
        <div class="hero-stat">
          <div class="hero-stat-value">${stats.avgLevel}<small>ур.</small></div>
          <div class="hero-stat-label">${icon('shield')} средний уровень павших</div>
        </div>
      </div>
    </section>

    ${tickerBlock}

    <section class="section">
      <div class="container">
        <div class="section-head reveal">
          <div>
            <div class="eyebrow">Сводка</div>
            <h2 class="section-title">Летопись в <em>цифрах</em></h2>
            <p class="section-sub">Живая статистика смертей: от первых шагов в Клеарфелле до финальных залов Ваал.</p>
          </div>
          <a class="link-arrow" href="#/stats">Полная статистика ${icon('arrow', 'icon--sm')}</a>
        </div>
        <div class="stats-grid">
          ${statCard('clock', stats.today, 'за последние 24 часа', `пик сезона · ${fmt(stats.week)} за неделю`, true)}
          ${statCard('skull', stats.week, 'за последние 7 дней', `в среднем ${Math.round(stats.week / 7)} в день`, true)}
          ${statCard('user', stats.uniqueCharacters, 'уникальных изгнанников', 'каждая смерть уникальна', true)}
          ${statCard('crown', stats.topBoss?.count || 0, 'смертей у главного босса', stats.topBoss ? `${esc(stats.topBoss.name)} · ${stats.topBoss.share}%` : 'пока нет данных', true)}
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container split-grid">
        <article class="panel ornate reveal">
          <div class="panel-head">
            <div class="panel-title">${icon('crown')} Смертоносные имена</div>
            <a class="panel-link" href="#/wiki">Все досье →</a>
          </div>
          <div class="killer-list">
            ${topBosses.length ? topBosses.map((item, index) => killerRow(item, index, maxKill)).join('') : emptyState('Пока нет данных', 'Смертей ещё нет, поэтому рейтинг пуст.', 'crown')}
          </div>
          <div style="padding:14px 22px;border-top:1px solid rgba(200,169,106,.08)">
            <a class="link-arrow" href="#/stats">Все убийцы ${icon('arrow', 'icon--sm')}</a>
          </div>
        </article>

        <article class="panel ornate reveal">
          <div class="panel-head">
            <div class="panel-title">${icon('pin')} География смертей</div>
            <a class="panel-link" href="#/stats">Фильтры →</a>
          </div>
          <div class="loc-list">
            ${topLocations.length ? topLocations.map(locationRow).join('') : emptyState('Пока нет данных', 'География появится после первых записей.', 'pin')}
          </div>
          <div style="padding:14px 22px;border-top:1px solid rgba(200,169,106,.08)">
            <span class="panel-link">${fmt(stats.byAct.reduce((sum, act) => sum + act.count, 0))} смертей нанесено на карту</span>
          </div>
        </article>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container">
        <div class="section-head reveal">
          <div>
            <div class="eyebrow">Архив</div>
            <h2 class="section-title">Что убивает <em>чаще всего</em></h2>
            <p class="section-sub">Пять имён, которые чаще других появляются в причине смерти. Нажмите на имя, чтобы открыть досье с уязвимостями.</p>
          </div>
          <a class="link-arrow" href="#/wiki">Вся вики ${icon('arrow', 'icon--sm')}</a>
        </div>
        <div class="chips reveal" style="gap:10px">
          ${
            topKillers.length
              ? topKillers
                  .map(
                    (killer) =>
                      `<a class="chip" href="${killer.bossSlug ? `#/wiki/${esc(killer.bossSlug)}` : '#/stats'}">
                  ${icon('skull', 'icon--sm')} ${esc(killer.name)} <span class="count">${fmt(killer.count)}</span>
                </a>`
                  )
                  .join('')
              : '<span class="panel-link">Пока нет записей — добавьте первую.</span>'
          }
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container">
        <div class="section-head reveal">
          <div>
            <div class="eyebrow">Как это работает</div>
            <h2 class="section-title">Три шага до <em>бессмертия</em></h2>
          </div>
        </div>
        <div class="how-grid">
          <article class="how-card panel reveal">
            <div class="how-num">I</div>
            <h3>Зарегистрируйтесь</h3>
            <p>Создайте аккаунт изгнанника. Он нужен только для того, чтобы подписывать записи и вести личную летопись смертей.</p>
          </article>
          <article class="how-card panel reveal">
            <div class="how-num">II</div>
            <h3>Запишите смерть</h3>
            <p>Укажите персонажа, класс, уровень, локацию и причину. Чем точнее запись, тем полезнее статистика для всего сообщества.</p>
          </article>
          <article class="how-card panel reveal">
            <div class="how-num">III</div>
            <h3>Изучите врага</h3>
            <p>Откройте вики боссов: сопротивления, телеграфы атак и советы. Вернитесь в игру с планом, а не с надеждой.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="cta-band ornate reveal">
          <div class="cta-band-inner">
            <div>
              <div class="eyebrow">Ваша очередь</div>
              <h2>Смерть — это ещё не <em>конец истории</em></h2>
              <p>Добавьте свою запись в глобальную летопись. Пусть ваш опыт станет предупреждением для следующего изгнанника — или поводом для смеха над собственной жадностью.</p>
            </div>
            <div class="cta-actions">
              <a class="btn btn-primary" href="${ctaHref}">${icon('plus')} Записать смерть</a>
              <a class="btn btn-ghost" href="#/wiki">${icon('shield')} Открыть вики</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    title: 'Глобальная летопись смертей',
    mount(root) {
      root.querySelectorAll('.bar-fill[data-width]').forEach((bar) => {
        const width = bar.dataset.width;
        requestAnimationFrame(() => {
          setTimeout(() => {
            bar.style.width = width;
          }, 120);
        });
      });

      const feed = root.querySelector('#home-feed');
      const onFeedClick = (event) => {
        const item = event.target.closest('[data-death-id]');
        if (!item) return;
        const death = feedMap.get(item.dataset.deathId);
        if (death) openDeathModal(death);
      };
      feed?.addEventListener('click', onFeedClick);

      const updateFeed = async () => {
        try {
          const data = await api.deaths({ limit: 6 });
          feedMap = new Map(data.items.map((death) => [death.id, death]));
          if (feed) feed.innerHTML = data.items.map(feedItem).join('');
        } catch {
          // тихо игнорируем: следующая попытка через интервал
        }
      };

      const interval = window.setInterval(() => {
        if (!document.hidden) updateFeed();
      }, 25000);

      return () => {
        window.clearInterval(interval);
        feed?.removeEventListener('click', onFeedClick);
      };
    }
  };
}
