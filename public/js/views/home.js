import { api } from '../api.js';
import { app, ensureMeta, loadBosses } from '../state.js';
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
  emptyState,
  ownerAvatar,
  classAvatar
} from '../ui.js';

const STATHAM_QUOTES = [
  'Запомни: всего одна ошибка — и ты ошибся.',
  'Делай, как надо. Как не надо, не делай.',
  'Работа — это не волк. Работа — ворк. А волк — это ходить.',
  'Не будьте эгоистами, в первую очередь думайте о себе!',
  'Мы должны оставаться мыми, а они — оними.',
  'Марианскую впадину знаешь? Это я упал.',
  'Как говорил мой дед, «Я твой дед».',
  'Жи-ши пиши от души.',
  'Без подошвы тапочки — это просто тряпочки.',
  'Слово — не воробей. Вообще ничто не воробей, кроме самого воробья.',
  'Если тебе где-то не рады в рваных носках, то и в целых туда идти не стоит.',
  'Работа не волк. Никто не волк. Только волк волк.',
  'Если закрыть глаза, становится темно.',
  'Тут — это вам не там.',
  'В Риме был, а папы не видал.',
  'Кто рано встаёт — тому весь день спать хочется.',
  'Если ты смелый, ловкий и очень сексуальный — иди домой, ты пьян.'
];

function bossAccent(name) {
  return app.bosses?.find((boss) => boss.name === name)?.accent || '#9a5a4a';
}

function feedItem(death) {
  return `<button class="feed-item" type="button" data-death-id="${esc(death.id)}" aria-label="Подробнее о смерти ${esc(death.character)}">
    <span class="feed-avatar">${icon('skull')}</span>
    <span class="feed-body">
      <span class="feed-char">${esc(death.character)} <span class="lvl">${esc(death.level)} ур.</span>${death.owner ? `<span class="feed-owner">${ownerAvatar(death)} ${esc(death.owner)}</span>` : ''}</span>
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

function homeLadderRow(item) {
  const top = item.rank <= 3 ? ` is-top ladder-rank--${item.rank}` : '';
  return `<tr class="${item.rank <= 3 ? 'is-top' : ''}" data-death-id="${esc(item.id)}" tabindex="0" aria-label="Подробнее о персонаже ${esc(item.character)}">
    <td><span class="ladder-rank${top}">${item.rank === 1 ? icon('crown') : ''}${String(item.rank).padStart(2, '0')}</span></td>
    <td>
      <div class="death-char">
        ${classAvatar(item)}
        <span>
          <span class="char-name">${esc(item.character)}</span>
          <span class="char-class">${esc(item.className)}</span>
        </span>
      </div>
    </td>
    <td>${item.owner ? `<span class="owner-cell">${ownerAvatar(item)} ${esc(item.owner)}</span>` : '<span class="owner-cell owner-cell--empty">неизвестный изгнанник</span>'}</td>
    <td><span class="level-pill level-pill--lg">${esc(item.level)}<small>ур.</small></span></td>
    <td><div class="cell-location"><b>${esc(item.location)}</b><span>${esc(actName(item.act))}</span></div></td>
    <td><span class="cell-killer">${esc(item.killer)}</span></td>
  </tr>`;
}

export async function homeView() {
  const [stats, , meta, ladder] = await Promise.all([
    api.stats(),
    loadBosses(),
    ensureMeta(),
    api.ladder()
  ]);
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
  const topLocations = stats.topLocations.slice(0, 7);
  const topLadder = (ladder.items || []).slice(0, 5);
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
        <div class="eyebrow eyebrow--both">Ладдер Смертей · PoE2</div>
          <div class="hero-title-center">
            <div class="hero-title-wrap">
              <h1 class="hero-title">
                <span class="line-2" id="hero-quote">${esc(STATHAM_QUOTES[0])}</span>
              </h1>
              <p class="hero-credit">Джейсон Стетхем ©</p>
            </div>
          </div>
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
            <div class="eyebrow">Статистика</div>
            <h2 class="section-title">Сводка в <em>цифрах</em></h2>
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
      <div class="container">
        <div class="section-head reveal">
          <div>
            <div class="eyebrow">Рейтинг</div>
            <h2 class="section-title">Ладдер <em>персонажей</em></h2>
            <p class="section-sub">Сильнейшие изгнанники по максимальному уровню, на котором они отмечены в летописи. Нажмите на строку, чтобы открыть карточку.</p>
          </div>
          <a class="link-arrow" href="#/ladder">Полный ладдер ${icon('arrow', 'icon--sm')}</a>
        </div>
        <article class="panel ornate reveal">
          <div class="panel-head">
            <div class="panel-title">${icon('crown')} Топ изгнанников</div>
            <a class="panel-link" href="#/ladder">Все ${fmt(ladder.total || 0)} →</a>
          </div>
          ${
            topLadder.length
              ? `<div class="table-wrap">
            <table class="death-table ladder-table">
              <thead>
                <tr>
                  <th>Место</th>
                  <th>Персонаж</th>
                  <th>Владелец</th>
                  <th>Ур.</th>
                  <th>Где погиб</th>
                  <th>Убийца</th>
                </tr>
              </thead>
              <tbody id="home-ladder">${topLadder.map(homeLadderRow).join('')}</tbody>
            </table>
          </div>`
              : emptyState('Ладдер пока пуст', 'Персонажи появятся здесь после первой записи в летописи.', 'crown')
          }
        </article>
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

      // Ротация цитат Джейсона Стетхема в шапке
      const heroQuote = root.querySelector('#hero-quote');
      let quoteIndex = 0;
      const quoteInterval = window.setInterval(() => {
        quoteIndex = (quoteIndex + 1) % STATHAM_QUOTES.length;
        if (heroQuote) heroQuote.textContent = STATHAM_QUOTES[quoteIndex];
      }, 15000);

      const feed = root.querySelector('#home-feed');
      const onFeedClick = (event) => {
        const item = event.target.closest('[data-death-id]');
        if (!item) return;
        const death = feedMap.get(item.dataset.deathId);
        if (death) openDeathModal(death);
      };
      feed?.addEventListener('click', onFeedClick);

      const ladderBody = root.querySelector('#home-ladder');
      const ladderById = new Map(topLadder.map((item) => [item.id, item]));
      const onLadderClick = (event) => {
        const row = event.target.closest('[data-death-id]');
        if (!row) return;
        const item = ladderById.get(row.dataset.deathId);
        if (item) openDeathModal(item);
      };
      const onLadderKey = (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const row = event.target.closest('tr[data-death-id]');
        if (!row) return;
        event.preventDefault();
        const item = ladderById.get(row.dataset.deathId);
        if (item) openDeathModal(item);
      };
      ladderBody?.addEventListener('click', onLadderClick);
      ladderBody?.addEventListener('keydown', onLadderKey);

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
        window.clearInterval(quoteInterval);
        feed?.removeEventListener('click', onFeedClick);
        ladderBody?.removeEventListener('click', onLadderClick);
        ladderBody?.removeEventListener('keydown', onLadderKey);
      };
    }
  };
}
