import { api } from '../api.js';
import { loadBosses } from '../state.js';
import { esc, fmt, icon, sigil, skulls, dangerDots, actName, emptyState } from '../ui.js';
import { bossArt, ART_CREDIT } from '../boss-art.js';

const EL_COLORS = {
  fire: '#e07a3e',
  cold: '#74c9e8',
  lightning: '#e6d15c',
  chaos: '#b07be0',
  physical: '#c8b79b',
  poison: '#83bd5b'
};

const EL_LABELS = {
  fire: 'Огонь',
  cold: 'Холод',
  lightning: 'Молния',
  chaos: 'Хаос',
  physical: 'Физический',
  poison: 'Яд'
};

function colorOf(element) {
  return EL_COLORS[element] || '#c8b79b';
}

function labelOf(element) {
  return EL_LABELS[element] || element;
}

function vulnBlock(boss) {
  if (!boss.vulnerabilities.length) {
    return `<div class="vuln-list">
      <div class="vuln-item" style="--el:#8a8072">
        <span class="el-dot"></span>
        <div>
          <b>Стихийных слабостей нет</b>
          <span>Подтверждённых слабостей нет в открытых данных (Maxroll для актов I–IV, PoE2DB для V–VI). Наращивайте общий урон и пробитие брони, а в защите ориентируйтесь на типы урона босса.</span>
        </div>
      </div>
    </div>`;
  }
  return `<div class="vuln-list">
    ${boss.vulnerabilities
      .map(
        (vuln) => `<div class="vuln-item" style="--el:${colorOf(vuln.element)}">
          <span class="el-dot"></span>
          <div>
            <b>${esc(vuln.label || labelOf(vuln.element))}${vuln.bonus ? ` <span class="bonus">${esc(vuln.bonus)}</span>` : ''}</b>
            <span>${esc(vuln.note || 'Подтверждённая сообществом слабость.')}</span>
          </div>
        </div>`
      )
      .join('')}
  </div>`;
}

function resistanceBlock(boss) {
  if (!boss.resistances?.length) {
    return '<p style="color:var(--muted);font-size:11px">Подтверждённых сопротивлений нет: источники не приводят точных значений.</p>';
  }
  return boss.resistances
    .map(
      (res) => `<div class="res-row" style="--el:${colorOf(res.element)}">
        <span class="name">${esc(labelOf(res.element))}</span>
        <span class="res-track"><span class="res-fill" style="width:${Math.max(0, Math.min(100, Math.round((res.value / 75) * 100)))}%"></span></span>
        <span class="value">${esc(res.value)}%</span>
      </div>
      ${res.note ? `<p style="color:var(--muted);font-size:9.5px;margin:-3px 0 10px 66px">${esc(res.note)}</p>` : ''}`
    )
    .join('');
}

function phaseCard(phase, index) {
  return `<section class="phase-card">
    <div class="phase-head">
      <h3>${esc(phase.name)}</h3>
      <p>${esc(phase.description)}</p>
    </div>
    <div class="phase-attacks">
      ${phase.attacks
        .map(
          (attack, attackIndex) => `<details class="attack" ${index === 0 && attackIndex === 0 ? 'open' : ''}>
            <summary>
              ${esc(attack.name)}
              ${dangerDots(attack.danger)}
            </summary>
            <div class="attack-body">
              <p class="tell"><b>Телеграф.</b> ${esc(attack.tell)}</p>
              <p class="advice"><b>Ответ.</b> ${esc(attack.advice)}</p>
            </div>
          </details>`
        )
        .join('')}
    </div>
  </section>`;
}

function notFound() {
  return {
    html: `<div class="container"><div class="error-box panel ornate">
      ${emptyState('Босс не найден', 'Возможно, досье ещё не написано или ссылка устарела.', 'shield')}
      <a class="btn btn-ghost" href="#/wiki">Вернуться в вики</a>
    </div></div>`,
    title: 'Босс не найден'
  };
}

export async function bossView({ params }) {
  const [data, bosses] = await Promise.all([api.boss(params.slug), loadBosses()]);
  const boss = data.boss;
  if (!boss) return notFound();
  const art = bossArt(boss.slug);

  const sorted = [...bosses].sort((a, b) => a.act - b.act || a.level - b.level || a.name.localeCompare(b.name));
  const index = sorted.findIndex((item) => item.slug === boss.slug);
  const prev = index > 0 ? sorted[index - 1] : null;
  const next = index >= 0 && index < sorted.length - 1 ? sorted[index + 1] : null;
  const statsHref = `#/stats?q=${encodeURIComponent(boss.name)}`;

  const html = `
    <div class="boss-page" style="--accent:${boss.accent}">
      <header class="boss-hero">
        <div class="container">
          <div class="breadcrumb" style="padding-top:24px">
            <a href="#/">Главная</a><span class="sep">/</span>
            <a href="#/wiki">Вики боссов</a><span class="sep">/</span>
            <span class="current">${esc(boss.name)}</span>
          </div>

          <div class="boss-hero-inner">
            ${
              art
                ? `<figure class="boss-portrait"><img src="${art}" alt="Изображение босса ${esc(boss.name)}" width="300" height="400" /></figure>`
                : `<div class="boss-sigil">${sigil(boss.slug, boss.accent)}</div>`
            }
            <div class="boss-titles">
              <div class="eyebrow">${esc(actName(boss.act))} · ${esc(boss.kind)} · ${esc(boss.location)}</div>
              <h1>${esc(boss.name)}</h1>
              <div class="epithet">${esc(boss.epithet)}</div>
              <p class="intro">${esc(boss.intro)}</p>
              <div class="boss-meta">
                <span class="boss-meta-item">${icon('pin')} ${esc(boss.location)}</span>
                <span class="boss-meta-item">${icon('shield')} ${esc(boss.level)} уровень</span>
                <span class="boss-meta-item">${icon('skull')} сложность ${boss.difficulty}/5</span>
                <span class="boss-meta-item">${icon('crown')} ${esc(boss.kind)}</span>
              </div>
            </div>
            <div class="boss-hero-stats">
              <div class="boss-hero-stat"><b>${fmt(boss.stats.deaths)}</b><span>смертей в летописи</span></div>
              <div class="boss-hero-stat"><b>${boss.stats.share}%</b><span>от всех смертей</span></div>
              <div class="boss-hero-stat" style="display:flex;align-items:center;gap:3px">${skulls(boss.difficulty)}</div>
            </div>
          </div>
        </div>
      </header>

      <div class="container boss-layout">
        <div class="boss-main">
          <section class="boss-section">
            <div class="boss-section-head">
              <div class="eyebrow">Летопись</div>
              <span class="rule"></span>
            </div>
            <p class="boss-lore">${esc(boss.lore)}</p>
          </section>

          <section class="boss-section">
            <div class="boss-section-head">
              <div class="eyebrow">Тактика по фазам</div>
              <span class="rule"></span>
            </div>
            ${boss.phases.map(phaseCard).join('')}
          </section>

          <section class="boss-section">
            <div class="boss-section-head">
              <div class="eyebrow">Советы выживания</div>
              <span class="rule"></span>
            </div>
            <ul class="tip-list">
              ${boss.tips.map((tip) => `<li>${esc(tip)}</li>`).join('')}
            </ul>
          </section>

          <div class="boss-nav">
            ${
              prev
                ? `<a href="#/wiki/${esc(prev.slug)}"><span>← Предыдущий</span><b>${esc(prev.name)}</b></a>`
                : '<span></span>'
            }
            ${
              next
                ? `<a href="#/wiki/${esc(next.slug)}" style="text-align:right"><span>Следующий →</span><b>${esc(next.name)}</b></a>`
                : '<span></span>'
            }
          </div>
        </div>

        <aside class="boss-aside">
          <div class="panel ornate aside-block">
            <h3>${icon('spark')} Слабости</h3>
            ${vulnBlock(boss)}
          </div>

          <div class="panel ornate aside-block">
            <h3>${icon('shield')} Сопротивления</h3>
            ${resistanceBlock(boss)}
            <h3 style="margin-top:18px">${icon('sword')} Типы урона</h3>
            <div class="dmg-list">
              ${boss.damageTypes.map((type) => `<span class="dmg-chip" style="--el:${colorOf(type)}">${esc(labelOf(type))}</span>`).join('')}
            </div>
          </div>

          <div class="panel ornate aside-block">
            <h3>${icon('skull')} Смертность</h3>
            <div class="share-caption"><span>Записей в летописи</span><b>${fmt(boss.stats.deaths)}</b></div>
            <div class="share-meter">
              <div class="bar"><span class="bar-fill bar-fill--blood" style="width:${Math.min(100, Math.max(2, boss.stats.share * 4))}%"></span></div>
            </div>
            <p style="margin-top:8px;color:var(--muted);font-size:10px;line-height:1.55">${boss.stats.share}% всех смертей в летописи связаны с этим противником.</p>
            <a class="btn btn-ghost btn-sm btn-block" href="${statsHref}" style="margin-top:12px">${icon('search')} Смерти у босса</a>
          </div>

          <div class="panel ornate aside-block">
            <h3>${icon('pin')} Где найти</h3>
            <div class="share-caption"><span>${esc(actName(boss.act))}</span><b>${esc(boss.location)}</b></div>
            <div class="share-caption" style="margin-top:5px"><span>Уровень области</span><b>${esc(boss.level)}</b></div>
            <div class="share-caption" style="margin-top:5px"><span>Тип встречи</span><b>${esc(boss.kind)}</b></div>
          </div>

          <div class="panel ornate aside-block">
            <h3>${icon('crown')} Награды</h3>
            <ul class="reward-list">
              ${boss.rewards.map((reward) => `<li>${esc(reward)}</li>`).join('')}
            </ul>
          </div>

          <a class="btn btn-dark btn-sm btn-block" href="#/wiki">${icon('arrow')} Все досье</a>
        </aside>
      </div>

      <div class="container">
        <p class="art-credit">${ART_CREDIT}</p>
      </div>
    </div>
  `;

  return {
    html,
    title: `${boss.name} — вики боссов`,
    mount(root) {
      requestAnimationFrame(() => {
        root.querySelectorAll('.bar-fill[style*="width"]').forEach((bar) => {
          const width = bar.style.width;
          bar.style.width = '0%';
          setTimeout(() => {
            bar.style.width = width;
          }, 120);
        });
      });
    }
  };
}
