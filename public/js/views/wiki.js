import { ensureMeta, loadBosses } from '../state.js';
import { esc, fmt, icon, sigil, skulls, emptyState } from '../ui.js';
import { bossArt, ART_CREDIT } from '../boss-art.js';

function vulnChips(boss) {
  if (!boss.vulnerabilities?.length) {
    return '<span class="vuln-chip vuln-chip--none">нет подтверждённых слабостей</span>';
  }
  return boss.vulnerabilities
    .slice(0, 3)
    .map((vuln) => {
      const element = {
        fire: '#e07a3e',
        cold: '#74c9e8',
        lightning: '#e6d15c',
        chaos: '#b07be0',
        physical: '#c8b79b',
        poison: '#83bd5b'
      }[vuln.element] || '#c8b79b';
      return `<span class="vuln-chip" style="--el:${element}"><span class="el-dot"></span>${esc(vuln.label || vuln.element)}${vuln.bonus ? ` · ${esc(vuln.bonus)}` : ''}</span>`;
    })
    .join('');
}

function bossCard(boss) {
  const art = bossArt(boss.slug);
  return `<article class="boss-card" style="--accent:${boss.accent}" data-boss-card data-act="${boss.act}" data-search="${esc(
    `${boss.name} ${boss.epithet} ${boss.location} ${boss.intro} ${boss.kind} ${boss.vulnerabilities.map((v) => v.label).join(' ')}`.toLowerCase()
  )}">
    <div class="boss-card-art${art ? ' has-art' : ''}">
      ${
        art
          ? `<img class="boss-card-img" src="${art}" alt="Изображение босса ${esc(boss.name)}" loading="lazy" decoding="async" width="300" height="400" />`
          : ''
      }
      <span class="badge boss-act">Акт ${['I', 'II', 'III', 'IV', 'V', 'VI'][boss.act - 1] || boss.act} · ${esc(boss.kind)}</span>
      <span class="boss-diff" title="Сложность ${boss.difficulty} из 5">${skulls(boss.difficulty)}</span>
      ${art ? '' : `<span class="boss-card-sigil">${sigil(boss.slug, boss.accent)}</span>`}
    </div>
    <div class="boss-card-body">
      <h3 class="boss-name"><a href="#/wiki/${esc(boss.slug)}">${esc(boss.name)}</a></h3>
      <div class="boss-epithet">${esc(boss.epithet)}</div>
      <p class="boss-intro">${esc(boss.intro)}</p>
      <div class="vuln-chips">${vulnChips(boss)}</div>
      <div class="boss-card-foot">
        <span class="boss-deaths">${icon('skull')} <b>${fmt(boss.stats.deaths)}</b> смертей · ${boss.stats.share}%</span>
        <a class="boss-open" href="#/wiki/${esc(boss.slug)}">Досье ${icon('arrow')}</a>
      </div>
    </div>
  </article>`;
}

export async function wikiView() {
  const [meta, bosses] = await Promise.all([ensureMeta(), loadBosses()]);
  const actMeta = new Map((meta.acts || []).map((act) => [act.id, act]));
  const groups = [1, 2, 3, 4, 5, 6].map((act) => ({
    act,
    info: actMeta.get(act),
    bosses: bosses
      .filter((boss) => boss.act === act)
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
  }));
  const totalDeaths = bosses.reduce((sum, boss) => sum + boss.stats.deaths, 0);
  const deadliest = bosses.slice().sort((a, b) => b.stats.deaths - a.stats.deaths)[0];
  const hasDeaths = deadliest && deadliest.stats.deaths > 0;
  const actCounts = {};
  for (const boss of bosses) actCounts[boss.act] = (actCounts[boss.act] || 0) + 1;

  const actBlurb = {
    1: 'Огам: речной берег, Грелвуд, кладбище вечных и поместье графа.',
    2: 'Вастири: пустыня, шахты Маудуна, усыпальницы и шпили Дешара.',
    3: 'Утзаал: джунгли, храм Копек и укрепления Ваал.',
    4: 'Нгамакануи: Каруйский архипелаг — вулканы, песчаные острова и Сердце Племени.',
    5: 'Ориат: гавань, трущобы Теополиса, Сумеречный Орден и Площадь Спасителя.',
    6: 'Сны Асалы, Дориани, Тавакаи и Орианы, Нексус Кошмара и Зверь. Точное название акта в источниках не подтверждено.'
  };

  const html = `
    <header class="page-head">
      <div class="container page-head-inner">
        <div>
          <div class="breadcrumb"><a href="#/">Главная</a><span class="sep">/</span><span class="current">Вики боссов</span></div>
          <div class="eyebrow eyebrow--both" style="margin-top:14px">Досье · типы урона · телеграфы</div>
          <h1>Вики <em>боссов</em></h1>
          <p>Типы урона, фазы и советы по выживанию. Акты I–IV сверены с Maxroll Campaign Guide, акты V–VI — с датамайном PoE2DB (патч 1.0). Слабости показаны только там, где подтверждены источником.</p>
        </div>
        <div class="page-actions">
          <a class="btn btn-ghost" href="#/stats">${icon('skull')} Статистика смертей</a>
        </div>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <div class="summary-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
          <article class="stat-card panel">
            <div class="stat-icon">${icon('shield')}</div>
            <div class="stat-value">${fmt(bosses.length)}</div>
            <div class="stat-label">досье в вики</div>
            <div class="stat-sub">акты I–VI: сюжетные, опциональные и финальные боссы</div>
          </article>
          <article class="stat-card panel">
            <div class="stat-icon">${icon('skull')}</div>
            <div class="stat-value">${fmt(totalDeaths)}</div>
            <div class="stat-label">смертей от боссов</div>
            <div class="stat-sub">по данным летописи</div>
          </article>
          <article class="stat-card panel">
            <div class="stat-icon">${icon('crown')}</div>
            <div class="stat-value" style="font-size:22px;line-height:1.25">${hasDeaths ? esc(deadliest.name) : '—'}</div>
            <div class="stat-label">самый смертоносный</div>
            <div class="stat-sub">${hasDeaths ? `${fmt(deadliest.stats.deaths)} записей` : 'пока нет записей'}</div>
          </article>
        </div>

        <div class="wiki-toolbar panel ornate reveal">
          <label class="search-field">
            <span class="sr-only">Поиск по боссам</span>
            ${icon('search')}
            <input class="input" type="search" id="wiki-search" placeholder="Имя, локация, слабость…" autocomplete="off" />
          </label>
          <div class="chips" id="wiki-chips">
            <button class="chip is-active" type="button" data-act="">Все <span class="count">${bosses.length}</span></button>
            ${[1, 2, 3, 4, 5, 6]
              .map(
                (act) => `<button class="chip" type="button" data-act="${act}">Акт ${['I', 'II', 'III', 'IV', 'V', 'VI'][act - 1]} <span class="count">${actCounts[act] || 0}</span></button>`
              )
              .join('')}
          </div>
          <span class="filter-count" id="wiki-count">Показано <b>${bosses.length}</b></span>
        </div>

        <div class="wiki-acts" id="wiki-grid">
          ${groups
            .map(
              (group) => `<section class="wiki-act" data-act-section="${group.act}">
            <div class="wiki-act-head">
              <div>
                <div class="eyebrow">Досье акта</div>
                <h2>${esc(group.info?.name || `Акт ${group.act}`)} — ${esc(group.info?.region || '')}</h2>
                <p>${esc(actBlurb[group.act] || '')}</p>
              </div>
              <span class="wiki-act-count">${group.bosses.length} боссов</span>
            </div>
            <div class="wiki-grid">${group.bosses.map(bossCard).join('')}</div>
          </section>`
            )
            .join('')}
        </div>
        <div id="wiki-empty" hidden>${emptyState('Ничего не найдено', 'Попробуйте другое имя, локацию или стихию.', 'search')}</div>
        <p class="art-credit">${ART_CREDIT}</p>
      </div>
    </section>
  `;

  return {
    html,
    title: 'Вики боссов',
    mount(root) {
      const search = root.querySelector('#wiki-search');
      const chips = root.querySelector('#wiki-chips');
      const grid = root.querySelector('#wiki-grid');
      const empty = root.querySelector('#wiki-empty');
      const count = root.querySelector('#wiki-count');
      const cards = [...grid.querySelectorAll('[data-boss-card]')];
      const sections = [...grid.querySelectorAll('[data-act-section]')];
      let act = '';

      const apply = () => {
        const q = search.value.trim().toLowerCase();
        let visible = 0;
        const sectionHits = new Map(sections.map((section) => [section, 0]));
        for (const card of cards) {
          const matchAct = !act || card.dataset.act === act;
          const matchText = !q || card.dataset.search.includes(q);
          const match = matchAct && matchText;
          card.style.display = match ? '' : 'none';
          if (match) {
            visible += 1;
            const section = card.closest('[data-act-section]');
            if (section) sectionHits.set(section, (sectionHits.get(section) || 0) + 1);
          }
        }
        for (const section of sections) {
          section.hidden = !sectionHits.get(section);
        }
        count.innerHTML = `Показано <b>${visible}</b>`;
        empty.hidden = visible > 0;
        grid.hidden = visible === 0;
      };

      search.addEventListener('input', apply);
      chips.addEventListener('click', (event) => {
        const chip = event.target.closest('[data-act]');
        if (!chip) return;
        act = chip.dataset.act;
        chips.querySelectorAll('.chip').forEach((item) => item.classList.toggle('is-active', item === chip));
        apply();
      });
    }
  };
}
