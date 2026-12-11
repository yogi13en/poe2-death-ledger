import { api } from '../api.js';
import { app, ensureMeta, loadBosses, navigate, setMe, isAuthed } from '../state.js';
import {
  esc,
  fmt,
  fmtDate,
  icon,
  timeAgo,
  openDeathModal,
  toast,
  emptyState,
  actName,
  avatarFor,
  AVATARS,
  classAvatar
} from '../ui.js';

function myTable(deaths) {
  if (!deaths.length) {
    return emptyState('Пока ни одной записи', 'Запишите первую смерть — и личная летопись начнётся.', 'skull');
  }
  return `<div class="table-wrap">
    <table class="death-table">
      <thead>
        <tr>
          <th>Персонаж</th>
          <th>Ур.</th>
          <th>Где погиб</th>
          <th>Причина</th>
          <th>Когда</th>
        </tr>
      </thead>
      <tbody>
        ${deaths
          .map(
            (death) => `<tr data-death-id="${esc(death.id)}" tabindex="0">
              <td>
                <div class="death-char">
                  ${classAvatar(death)}
                  <span><span class="char-name">${esc(death.character)}${death.auto ? `<span class="reported-mark" title="Обнаружено автоматически">${icon('spark', 'icon--sm')} авто</span>` : ''}</span><span class="char-class">${esc(death.className)}${death.owner ? ` · ${icon('user', 'icon--sm')} ${esc(death.owner)}` : ''}</span></span>
                </div>
              </td>
              <td><span class="level-pill">${esc(death.level)}<small>ур.</small></span></td>
              <td><div class="cell-location"><b>${esc(death.location)}</b><span>${esc(actName(death.act))}</span></div></td>
              <td><div class="cell-cause"><span class="cause-badge" style="--cause:${death.causeColor}">${esc(death.causeLabel)}</span><b>${esc(death.cause)}</b></div></td>
              <td><span class="cell-time">${esc(timeAgo(death.createdAt))}</span></td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>
  </div>`;
}

function poeCharacterRow(character, index, classNames) {
  const className = character.classId
    ? classNames.get(character.classId) || character.className
    : character.className;
  return `<div class="poe-char">
    ${classAvatar(
      { classId: character.classId, className: className || '', character: character.name },
      'char-avatar poe-char-avatar'
    )}
    <div class="poe-char-info">
      <span class="poe-char-name">${esc(character.name)}</span>
      <span class="poe-char-meta">
        ${className ? esc(className) : 'класс не распознан'} · <b>${fmt(character.level)}</b> ур.
        ${character.league ? `<span class="poe-char-league">${esc(character.league)}</span>` : ''}
      </span>
    </div>
    <button class="btn btn-dark btn-sm" type="button" data-poe-fill="${index}">${icon('arrow', 'icon--sm')} В форму</button>
    <button class="btn btn-ghost btn-sm poe-char-remove" type="button" data-poe-remove="${index}" title="Убрать из профиля">${icon('close', 'icon--sm')}</button>
  </div>`;
}

function poeBody(state, classNames) {
  const account = state?.account;
  const characters = state?.characters || [];
  const error = state?.error
    ? `<p class="poe-error">${icon('warn', 'icon--sm')} ${esc(state.error)}</p>`
    : '';

  if (!account) {
    return `<p class="poe-intro">
        Привяжите аккаунт Path of Exile — имя, класс и уровень персонажа можно будет подставить в форму одним нажатием.
      </p>
      <form class="poe-link" id="poe-link-form" novalidate>
        <input class="input" type="text" name="account" maxlength="40" placeholder="Ник аккаунта: Name#1234" autocomplete="off" required />
        <button class="btn btn-primary btn-sm" type="submit">${icon('plus', 'icon--sm')} Привязать</button>
      </form>
      ${error}
      <p class="poe-note">${icon('warn', 'icon--sm')} Официальный API GGG временно не принимает новые приложения, поэтому список загружается через poe.ninja. Ник с дискриминатором виден в профиле на pathofexile.com.</p>`;
  }

  return `<div class="poe-account">
      <span class="poe-account-tag">${icon('user', 'icon--sm')} ${esc(account)}</span>
      <span class="poe-account-updated">${state.updatedAt ? `обновлено ${esc(timeAgo(state.updatedAt))}` : ''}</span>
      <button class="btn btn-dark btn-sm" type="button" data-poe="refresh">${icon('clock', 'icon--sm')} Обновить</button>
      <button class="btn btn-ghost btn-sm" type="button" data-poe="unlink">${icon('close', 'icon--sm')} Отвязать</button>
    </div>
    ${error}
    ${
      characters.length
        ? `<div class="poe-list">${characters
            .map((character, index) => poeCharacterRow(character, index, classNames))
            .join('')}</div>`
        : `<p class="poe-empty">Персонажи не найдены. Проверьте, что они видимы в профиле Path of Exile, и нажмите «Обновить».</p>`
    }
    <p class="poe-note">${icon('spark', 'icon--sm')} «В форму» подставит имя, класс и уровень. Локацию и причину смерти укажите вручную.</p>`;
}

function poePanel(state, meta) {
  const classNames = new Map((meta.classes || []).map((cls) => [cls.id, cls.name]));
  return `<article class="panel ornate poe-panel" id="poe-panel">
    <div class="panel-head">
      <div class="panel-title">${icon('user')} Персонажи Path of Exile</div>
      <span class="panel-link" id="poe-status">${state?.account ? esc(state.account) : 'не привязан'}</span>
    </div>
    <div id="poe-body">${poeBody(state, classNames)}</div>
  </article>`;
}

function locationOptions(locationsByAct) {
  return locationsByAct
    .map(
      (act) => `<optgroup label="${esc(act.name)} — ${esc(act.region)}">
        ${act.locations
          .map((location) => `<option value="${esc(location.name)}">${esc(location.name)} · ${location.level} ур.</option>`)
          .join('')}
      </optgroup>`
    )
    .join('');
}

function poePendingItem(item, meta, locationsByAct) {
  const className = item.classId
    ? (meta.classes.find((cls) => cls.id === item.classId)?.name || item.className)
    : item.className;
  const classField = item.classId
    ? ''
    : `<label class="field">
        <span class="field-label">Класс</span>
        <select class="select" name="class" required>
          <option value="" disabled selected>Выберите класс…</option>
          ${meta.classes.map((cls) => `<option value="${cls.id}">${esc(cls.name)}</option>`).join('')}
        </select>
      </label>`;
  return `<form class="poe-pending-item" data-poe-pending="${esc(item.id)}" novalidate>
    <div class="poe-pending-head">
      ${classAvatar({ classId: item.classId, className: className || '', character: item.character }, 'char-avatar')}
      <div class="poe-pending-head-info">
        <span class="poe-char-name">${esc(item.character)}</span>
        <span class="poe-char-meta">${className ? esc(className) : 'класс не распознан'} · <b>${fmt(item.level)}</b> ур. · <span class="poe-char-league">${esc(item.league)}</span></span>
      </div>
      <span class="poe-pending-badge">${icon('skull', 'icon--sm')} смерть в Hardcore</span>
    </div>
    <div class="poe-pending-form">
      ${classField}
      <label class="field">
        <span class="field-label">Тип причины</span>
        <select class="select" name="causeType" required>
          ${meta.causes.map((cause) => `<option value="${cause.id}">${esc(cause.label)}</option>`).join('')}
        </select>
      </label>
      <label class="field">
        <span class="field-label">Где погиб <span>локация</span></span>
        <select class="select" name="location" required>
          <option value="" disabled selected>Выберите локацию…</option>
          ${locationOptions(locationsByAct)}
        </select>
      </label>
      <label class="field">
        <span class="field-label">Кто убил <span>босс, монстр или механика</span></span>
        <input class="input" type="text" name="killer" maxlength="60" list="killer-suggestions" placeholder="Граф Геонор" required />
      </label>
      <label class="field">
        <span class="field-label">Причина смерти <span>до 80 символов</span></span>
        <input class="input" type="text" name="cause" maxlength="80" placeholder="Волчий наскок" required />
      </label>
      <label class="field">
        <span class="field-label">Последняя мысль <span>необязательно</span></span>
        <input class="input" type="text" name="note" maxlength="240" placeholder="Необязательно" />
      </label>
    </div>
    <div class="poe-pending-actions">
      <button class="btn btn-primary btn-sm" type="submit">${icon('plus', 'icon--sm')} Записать в летопись</button>
      <button class="btn btn-ghost btn-sm" type="button" data-poe-dismiss="${esc(item.id)}">${icon('close', 'icon--sm')} Отклонить</button>
    </div>
  </form>`;
}

function poePendingPanel(pending, meta, locationsByAct) {
  if (!pending.length) return '';
  return `<article class="panel ornate poe-pending-panel" id="poe-pending-panel">
    <div class="panel-head">
      <div class="panel-title">${icon('warn')} Смерть в Hardcore — уточните детали</div>
      <span class="panel-link" id="poe-pending-count">${pending.length}</span>
    </div>
    <p class="poe-pending-intro">
      Обнаружена смерть персонажа в Hardcore. Имя, класс и уровень подставлены автоматически — укажите
      место и причину, чтобы запись попала в общую статистику.
    </p>
    <div id="poe-pending-body">${pending.map((item) => poePendingItem(item, meta, locationsByAct)).join('')}</div>
  </article>`;
}

function summaryStats(deaths) {
  const avg = deaths.length
    ? Math.round((deaths.reduce((sum, death) => sum + death.level, 0) / deaths.length) * 10) / 10
    : 0;
  return {
    total: deaths.length,
    avg,
    last: deaths[0] || null
  };
}

function bonusItem(item, done) {
  return `<label class="bonus-item ${done ? 'is-done' : ''}" data-bonus-item="${esc(item.id)}">
    <input type="checkbox" data-bonus-check="${esc(item.id)}" ${done ? 'checked' : ''} />
    <span class="bonus-box">${icon('check', 'icon--sm')}</span>
    <span class="bonus-text">
      <span class="bonus-task">${esc(item.task)} <span class="bonus-loc">${esc(item.location)}</span></span>
      <span class="bonus-reward">${esc(item.reward)}</span>
      ${
        item.choices?.length
          ? `<span class="bonus-choices">${item.choices.map((choice) => `<span>${esc(choice)}</span>`).join('')}</span>`
          : ''
      }
      ${item.note ? `<span class="bonus-note">${icon('warn', 'icon--sm')} ${esc(item.note)}</span>` : ''}
    </span>
  </label>`;
}

function bonusPanel(bonusData, doneSet) {
  const total = bonusData.total || 0;
  const doneCount = doneSet.size;
  const percent = total ? Math.round((doneCount / total) * 100) : 0;
  return `<article class="panel ornate bonus-panel" id="bonus-panel">
    <div class="panel-head">
      <div class="panel-title">${icon('crown')} Бонусы сюжетной кампании</div>
      <span class="panel-link" id="bonus-progress">${doneCount} / ${total}</span>
    </div>
    <p class="bonus-intro">
      Постоянные усиления за квесты кампании. Отмечайте полученные — прогресс сохранится в вашем аккаунте.
      <a href="https://guides.lootkeeper.com/poe2/bonusy-syuzhetnoy-kampanii" target="_blank" rel="noopener">Источник: гайд LootKeeper</a>.
    </p>
    <div class="bonus-progressbar"><span id="bonus-progress-fill" style="width:${percent}%"></span></div>
    <div class="bonus-groups">${bonusData.groups
      .map((group, index) => {
        const groupDone = group.items.filter((item) => doneSet.has(item.id)).length;
        return `<details class="bonus-group" data-bonus-group="${group.id}" ${index === 0 ? 'open' : ''}>
          <summary>
            <span class="bonus-group-name">${esc(group.name)}</span>
            <span class="bonus-group-region">${esc(group.region)}</span>
            <span class="bonus-group-count" data-bonus-group-count="${group.id}">${groupDone} / ${group.items.length}</span>
            ${icon('chevron', 'icon--sm')}
          </summary>
          <div class="bonus-items">${group.items.map((item) => bonusItem(item, doneSet.has(item.id))).join('')}</div>
        </details>`;
      })
      .join('')}</div>
    <div class="bonus-actions">
      <button class="btn btn-dark btn-sm" type="button" id="bonus-reset">${icon('close', 'icon--sm')} Сбросить все отметки</button>
      <span class="bonus-hint">${icon('spark', 'icon--sm')} Отметки хранятся в вашем аккаунте</span>
    </div>
  </article>`;
}

export async function accountView() {
  if (!isAuthed()) return { redirect: '/login?next=account' };

  const [meta, mine, , bonusData, bonusState, poeStateRaw] = await Promise.all([
    ensureMeta(),
    api.myDeaths(),
    loadBosses(),
    api.bonuses(),
    api.myBonuses(),
    api.poe().catch(() => ({
      account: null,
      characters: [],
      updatedAt: null,
      pending: [],
      error: 'Не удалось загрузить подключение Path of Exile.'
    }))
  ]);
  let deaths = mine.deaths || [];
  const bonusDone = new Set(bonusState.done || []);
  let poeState = poeStateRaw;
  let pending = Array.isArray(poeState?.pending) ? poeState.pending : [];
  const summary = summaryStats(deaths);
  const locationsByAct = meta.acts
    .map((act) => ({
      ...act,
      locations: meta.locations.filter((location) => location.act === act.id).sort((a, b) => a.level - b.level)
    }))
    .filter((act) => act.locations.length);

  const html = `
    <section class="section section--tight">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Главная</a><span class="sep">/</span><span class="current">Личный кабинет</span></div>

        <div class="account-head">
          <div class="account-avatar" id="account-avatar">${avatarFor(app.me, 'avatar-lg')}</div>
          <div class="account-title">
            <div class="eyebrow">Профиль изгнанника</div>
            <h1>${esc(app.me.username)}</h1>
            <p>${esc(app.me.email)} · в летописи с ${esc(fmtDate(app.me.createdAt).slice(0, 10))}</p>
          </div>
          <div class="account-head-actions">
            <a class="btn btn-ghost btn-sm" href="#/stats">${icon('skull')} Статистика</a>
            <button class="btn btn-dark btn-sm" type="button" id="account-logout">${icon('logout')} Выйти</button>
          </div>
        </div>

        <div class="account-stats">
          <article class="stat-card panel">
            <div class="stat-icon">${icon('skull')}</div>
            <div class="stat-value" id="my-total">${fmt(summary.total)}</div>
            <div class="stat-label">моих записей</div>
            <div class="stat-sub">в глобальной летописи</div>
          </article>
          <article class="stat-card panel">
            <div class="stat-icon">${icon('shield')}</div>
            <div class="stat-value" id="my-avg">${summary.avg || '—'}</div>
            <div class="stat-label">средний уровень</div>
            <div class="stat-sub">на момент смерти</div>
          </article>
          <article class="stat-card panel">
            <div class="stat-icon">${icon('clock')}</div>
            <div class="stat-value" id="my-last" style="font-size:20px;line-height:1.3">${summary.last ? esc(timeAgo(summary.last.createdAt)) : '—'}</div>
            <div class="stat-label">последняя смерть</div>
            <div class="stat-sub">${summary.last ? esc(summary.last.location) : 'летопись ждёт'}</div>
          </article>
        </div>

        <article class="panel ornate avatar-panel">
          <div class="panel-head">
            <div class="panel-title">${icon('spark')} Аватар изгнанника</div>
            <span class="panel-link" id="avatar-status">${app.me.avatarFile ? 'свой файл' : app.me.avatar ? 'выбран сигил' : 'буква имени'}</span>
          </div>

          <div class="avatar-upload">
            <div class="avatar-upload-preview" id="avatar-upload-preview">
              ${avatarFor(app.me, 'avatar-lg')}
            </div>
            <div class="avatar-upload-actions">
              <input type="file" id="avatar-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden />
              <button class="btn btn-primary btn-sm" type="button" id="avatar-upload-btn">${icon('plus')} Загрузить с компьютера</button>
              <button class="btn btn-dark btn-sm" type="button" id="avatar-upload-remove" ${app.me.avatarFile ? '' : 'disabled'}>${icon('close', 'icon--sm')} Убрать</button>
              <span class="avatar-upload-note">PNG, JPEG, WebP или GIF до 2 МБ</span>
            </div>
          </div>

          <div class="avatar-grid" id="avatar-grid">
            <button class="avatar-option ${!app.me.avatar && !app.me.avatarFile ? 'is-active' : ''}" type="button" data-avatar="" title="Буква имени">
              ${avatarFor({ username: app.me.username }, 'avatar-md')}
            </button>
            ${AVATARS.map(
              (avatar) => `<button class="avatar-option ${app.me.avatar === avatar.id ? 'is-active' : ''}" type="button" data-avatar="${esc(avatar.id)}" title="${esc(avatar.label)}">
                ${avatarFor({ avatar: avatar.id }, 'avatar-md')}
              </button>`
            ).join('')}
          </div>
          <p class="avatar-note" id="avatar-note">Загрузите свой файл или выберите сигил — аватар виден всем в ладдере и архиве.</p>
        </article>

        ${bonusPanel(bonusData, bonusDone)}

        ${poePanel(poeState, meta)}

        <div id="poe-pending-slot">${poePendingPanel(pending, meta, locationsByAct)}</div>

        <div class="report-layout">
          <article class="panel ornate report-form">
            <div class="panel-head" style="padding:0 0 18px;border-bottom:1px solid rgba(200,169,106,.12);margin-bottom:22px">
              <div class="panel-title">${icon('plus')} Записать смерть</div>
              <span class="panel-link">${icon('check', 'icon--sm')} +1 к глобальной статистике</span>
            </div>

            <form id="report-form" class="form-grid" novalidate>
              <div class="form-error form-row" id="report-error" role="alert">${icon('warn')} <span id="report-error-text"></span></div>

              <label class="field">
                <span class="field-label">Имя персонажа <span>2–24 символа</span></span>
                <input class="input" type="text" name="character" maxlength="24" placeholder="Vaelthir" required />
              </label>

              <label class="field">
                <span class="field-label">Класс</span>
                <select class="select" name="class" required>
                  ${meta.classes.map((cls) => `<option value="${cls.id}">${esc(cls.name)}</option>`).join('')}
                </select>
              </label>

              <label class="field">
                <span class="field-label">Уровень</span>
                <input class="input" type="number" name="level" min="1" max="100" step="1" value="1" required />
              </label>

              <label class="field">
                <span class="field-label">Тип причины</span>
                <select class="select" name="causeType" required>
                  ${meta.causes.map((cause) => `<option value="${cause.id}">${esc(cause.label)}</option>`).join('')}
                </select>
              </label>

              <label class="field form-row">
                <span class="field-label">Где погиб <span>локация</span></span>
                <select class="select" name="location" required>
                  <option value="" disabled selected>Выберите локацию…</option>
                  ${locationsByAct
                    .map(
                      (act) => `<optgroup label="${esc(act.name)} — ${esc(act.region)}">
                        ${act.locations
                          .map((location) => `<option value="${esc(location.name)}">${esc(location.name)} · ${location.level} ур.</option>`)
                          .join('')}
                      </optgroup>`
                    )
                    .join('')}
                </select>
              </label>

              <label class="field">
                <span class="field-label">Кто убил <span>босс, монстр или механика</span></span>
                <input class="input" type="text" name="killer" maxlength="60" placeholder="Граф Геонор" list="killer-suggestions" required />
                <datalist id="killer-suggestions"></datalist>
              </label>

              <label class="field">
                <span class="field-label">Причина смерти <span>до 80 символов</span></span>
                <input class="input" type="text" name="cause" maxlength="80" placeholder="Волчий наскок" required />
              </label>

              <label class="field form-row">
                <span class="field-label">Последняя мысль <span>необязательно · до 240 символов</span></span>
                <textarea class="textarea" name="note" maxlength="240" placeholder="Например: «Откат был на кулдауне…»"></textarea>
              </label>

              <div class="form-row" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">
                <span class="form-note">Запись появится в глобальной статистике сразу после отправки.</span>
                <button class="btn btn-primary" type="submit" id="report-submit">${icon('plus')} <span>Внести в летопись</span></button>
              </div>
            </form>
          </article>

          <aside style="display:flex;flex-direction:column;gap:16px">
            <div class="panel ornate aside-block">
              <h3>${icon('shield')} Правила летописи</h3>
              <ol class="rules-list">
                <li>Одна запись — одна смерть. Не дублируйте записи ради статистики.</li>
                <li>Указывайте реальную локацию и причину: это помогает другим изгнанникам.</li>
                <li>Имя персонажа не должно содержать оскорблений и ссылок.</li>
                <li>Чужие смерти добавляйте только с согласия владельца персонажа.</li>
                <li>Данные публичны и видны в глобальном архиве.</li>
              </ol>
            </div>
            <div class="panel ornate aside-block">
              <h3>${icon('spark')} Совет</h3>
              <p style="color:var(--text-soft);font-family:var(--font-lore);font-size:16px;font-style:italic;line-height:1.6">
                «Записывай не только имя убийцы. Записывай, что ты сделал перед этим. Именно там прячется настоящая причина.»
              </p>
            </div>
            <div class="panel ornate aside-block">
              <h3>${icon('crown')} Быстрые ссылки</h3>
              <div style="display:flex;flex-direction:column;gap:7px">
                <a class="panel-link" href="#/wiki">${icon('shield', 'icon--sm')} Уязвимости боссов</a>
                <a class="panel-link" href="#/stats">${icon('skull', 'icon--sm')} Глобальная статистика</a>
                <a class="panel-link" href="#/stats?q=Count%20Geonor">${icon('search', 'icon--sm')} Смерти у Геонора</a>
              </div>
            </div>
          </aside>
        </div>

        <article class="panel ornate my-deaths">
          <div class="panel-head">
            <div class="panel-title">${icon('skull')} Моя летопись</div>
            <span class="panel-link" id="my-deaths-count">${fmt(deaths.length)} записей</span>
          </div>
          <div id="my-deaths-body">${myTable(deaths)}</div>
        </article>
      </div>
    </section>
  `;

  return {
    html,
    title: 'Личный кабинет',
    mount(root) {
      const form = root.querySelector('#report-form');
      const error = root.querySelector('#report-error');
      const errorText = root.querySelector('#report-error-text');
      const submit = root.querySelector('#report-submit');
      const submitLabel = submit.querySelector('span');
      const body = root.querySelector('#my-deaths-body');
      const count = root.querySelector('#my-deaths-count');
      const total = root.querySelector('#my-total');
      const avg = root.querySelector('#my-avg');
      const last = root.querySelector('#my-last');
      const lastSub = last?.parentElement?.querySelector('.stat-sub');
      const logout = root.querySelector('#account-logout');
      const killerInput = form.querySelector('[name="killer"]');
      const datalist = root.querySelector('#killer-suggestions');

      const bossNames = app.bosses?.map((boss) => boss.name) || [];
      datalist.innerHTML = bossNames.map((name) => `<option value="${esc(name)}"></option>`).join('');

      // Смена аватарки
      const avatarGrid = root.querySelector('#avatar-grid');
      const avatarStatus = root.querySelector('#avatar-status');
      const accountAvatar = root.querySelector('#account-avatar');
      const preview = root.querySelector('#avatar-upload-preview');
      const fileInput = root.querySelector('#avatar-file');
      const uploadBtn = root.querySelector('#avatar-upload-btn');
      const removeBtn = root.querySelector('#avatar-upload-remove');

      const applyUser = (user) => {
        setMe(user);
        if (accountAvatar) accountAvatar.innerHTML = avatarFor(user, 'avatar-lg');
        if (preview) preview.innerHTML = avatarFor(user, 'avatar-lg');
        if (avatarStatus) {
          avatarStatus.textContent = user.avatarFile ? 'свой файл' : user.avatar ? 'выбран сигил' : 'буква имени';
        }
        avatarGrid.querySelectorAll('.avatar-option').forEach((el) => {
          const raw = el.dataset.avatar;
          const active = raw === '' ? !user.avatar && !user.avatarFile : user.avatar === raw && !user.avatarFile;
          el.classList.toggle('is-active', active);
        });
        if (removeBtn) removeBtn.disabled = !user.avatarFile;
      };

      avatarGrid.addEventListener('click', async (event) => {
        const option = event.target.closest('[data-avatar]');
        if (!option) return;
        option.disabled = true;
        try {
          const result = await api.setAvatar(option.dataset.avatar || null);
          applyUser(result.user);
          toast(result.user.avatar ? 'Аватар обновлён.' : 'Аватар сброшен.', 'success');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          toast(err.message || 'Не удалось обновить аватар.', 'error');
        } finally {
          option.disabled = false;
        }
      });

      uploadBtn.addEventListener('click', () => fileInput.click());

      fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        fileInput.value = '';
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          toast('Файл больше 2 МБ.', 'error');
          return;
        }
        if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
          toast('Поддерживаются PNG, JPEG, WebP или GIF.', 'error');
          return;
        }
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          if (!base64) {
            toast('Не удалось прочитать файл.', 'error');
            return;
          }
          uploadBtn.disabled = true;
          try {
            const result = await api.setAvatarUpload(base64);
            applyUser(result.user);
            toast('Аватар загружен.', 'success');
          } catch (err) {
            if (err.status === 401) {
              setMe(null);
              navigate('/login?next=account');
              return;
            }
            toast(err.message || 'Не удалось загрузить аватар.', 'error');
          } finally {
            uploadBtn.disabled = false;
          }
        };
        reader.onerror = () => toast('Не удалось прочитать файл.', 'error');
        reader.readAsDataURL(file);
      });

      removeBtn.addEventListener('click', async () => {
        removeBtn.disabled = true;
        try {
          const result = await api.setAvatar(null);
          applyUser(result.user);
          toast('Своя аватарка убрана.', 'success');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          toast(err.message || 'Не удалось убрать аватар.', 'error');
        } finally {
          removeBtn.disabled = false;
        }
      });

      // Чек-лист бонусов кампании
      const bonusPanelEl = root.querySelector('#bonus-panel');
      const bonusReset = root.querySelector('#bonus-reset');
      const bonusProgress = root.querySelector('#bonus-progress');
      const bonusFill = root.querySelector('#bonus-progress-fill');

      const refreshBonus = () => {
        const total = bonusData.total || 0;
        const percent = total ? Math.round((bonusDone.size / total) * 100) : 0;
        if (bonusProgress) bonusProgress.textContent = `${bonusDone.size} / ${total}`;
        if (bonusFill) bonusFill.style.width = `${percent}%`;
        for (const group of bonusData.groups || []) {
          const el = root.querySelector(`[data-bonus-group-count="${group.id}"]`);
          if (el) {
            const count = group.items.filter((item) => bonusDone.has(item.id)).length;
            el.textContent = `${count} / ${group.items.length}`;
          }
        }
      };

      bonusPanelEl?.addEventListener('change', async (event) => {
        const checkbox = event.target.closest('[data-bonus-check]');
        if (!checkbox) return;
        const id = checkbox.dataset.bonusCheck;
        const item = bonusPanelEl.querySelector(`[data-bonus-item="${id}"]`);
        const value = checkbox.checked;
        if (value) bonusDone.add(id);
        else bonusDone.delete(id);
        item?.classList.toggle('is-done', value);
        refreshBonus();
        checkbox.disabled = true;
        try {
          const result = await api.setBonus(id, value);
          bonusDone.clear();
          for (const bonusId of result.done || []) bonusDone.add(bonusId);
          refreshBonus();
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          if (value) bonusDone.delete(id);
          else bonusDone.add(id);
          checkbox.checked = !value;
          item?.classList.toggle('is-done', !value);
          refreshBonus();
          toast(err.message || 'Не удалось сохранить отметку.', 'error');
        } finally {
          checkbox.disabled = false;
        }
      });

      bonusReset?.addEventListener('click', async () => {
        if (!window.confirm('Сбросить все отметки бонусов кампании?')) return;
        bonusReset.disabled = true;
        try {
          await api.resetBonuses();
          bonusDone.clear();
          bonusPanelEl.querySelectorAll('[data-bonus-check]').forEach((checkbox) => {
            checkbox.checked = false;
          });
          bonusPanelEl.querySelectorAll('[data-bonus-item]').forEach((item) => item.classList.remove('is-done'));
          refreshBonus();
          toast('Все отметки сброшены.', 'success');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          toast(err.message || 'Не удалось сбросить отметки.', 'error');
        } finally {
          bonusReset.disabled = false;
        }
      });

      // Персонажи Path of Exile
      const poeBodyEl = root.querySelector('#poe-body');
      const poeStatusEl = root.querySelector('#poe-status');
      const poeClassNames = new Map((meta.classes || []).map((cls) => [cls.id, cls.name]));
      const pendingSlot = root.querySelector('#poe-pending-slot');

      const renderPendingPanel = () => {
        if (pendingSlot) pendingSlot.innerHTML = poePendingPanel(pending, meta, locationsByAct);
      };

      const applyPoeState = (state) => {
        poeState = state;
        if (state && Array.isArray(state.pending)) {
          pending = state.pending;
          renderPendingPanel();
        }
        if (poeBodyEl) poeBodyEl.innerHTML = poeBody(state, poeClassNames);
        if (poeStatusEl) {
          poeStatusEl.textContent = state?.account || 'не привязан';
          poeStatusEl.classList.toggle('is-connected', Boolean(state?.account));
        }
      };

      const fillFromPoe = (character) => {
        if (!character) return;
        form.querySelector('[name="character"]').value = character.name;
        form.querySelector('[name="level"]').value = String(character.level || 1);
        if (character.classId) form.querySelector('[name="class"]').value = character.classId;
        error.classList.remove('is-visible');
        form.classList.add('is-flashing');
        window.setTimeout(() => form.classList.remove('is-flashing'), 1600);
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast(
          character.classId
            ? `Данные «${character.name}» подставлены в форму.`
            : `Имя и уровень подставлены. Класс «${character.className || 'не определён'}» выберите вручную.`,
          character.classId ? 'success' : 'info'
        );
      };

      poeBodyEl?.addEventListener('submit', async (event) => {
        const linkForm = event.target.closest('#poe-link-form');
        if (!linkForm) return;
        event.preventDefault();
        const input = linkForm.querySelector('[name="account"]');
        const button = linkForm.querySelector('button[type="submit"]');
        const previous = poeState;
        button.disabled = true;
        if (poeStatusEl) poeStatusEl.textContent = 'загружаю…';
        try {
          const result = await api.linkPoe(input.value);
          applyPoeState(result);
          toast(`Аккаунт ${result.account} привязан.`, 'success');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          applyPoeState({ ...previous, error: err.message || 'Не удалось загрузить персонажей.' });
        }
      });

      poeBodyEl?.addEventListener('click', async (event) => {
        const fillButton = event.target.closest('[data-poe-fill]');
        if (fillButton) {
          fillFromPoe(poeState?.characters?.[Number(fillButton.dataset.poeFill)]);
          return;
        }

        const removeButton = event.target.closest('[data-poe-remove]');
        if (removeButton) {
          const character = poeState?.characters?.[Number(removeButton.dataset.poeRemove)];
          if (!character) return;
          if (
            !window.confirm(
              `Убрать персонажа «${character.name}»${character.league ? ` (${character.league})` : ''} из профиля? Записи о его смертях останутся в ладдере и статистике.`
            )
          ) {
            return;
          }
          removeButton.disabled = true;
          try {
            const result = await api.removePoeCharacter(character.name, character.league);
            applyPoeState(result);
            toast(`Персонаж «${character.name}» убран из профиля.`, 'success');
          } catch (err) {
            if (err.status === 401) {
              setMe(null);
              navigate('/login?next=account');
              return;
            }
            toast(err.message || 'Не удалось убрать персонажа.', 'error');
            removeButton.disabled = false;
          }
          return;
        }

        const actionButton = event.target.closest('[data-poe]');
        if (!actionButton) return;
        const action = actionButton.dataset.poe;
        if (action === 'unlink' && !window.confirm(`Отвязать аккаунт ${poeState?.account || ''}?`)) return;

        const previous = poeState;
        actionButton.disabled = true;
        if (poeStatusEl) poeStatusEl.textContent = 'загружаю…';
        try {
          const result = action === 'unlink' ? await api.unlinkPoe() : await api.refreshPoe();
          applyPoeState(result);
          toast(action === 'unlink' ? 'Аккаунт Path of Exile отвязан.' : 'Список персонажей обновлён.', 'success');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          applyPoeState({ ...previous, error: err.message || 'Не удалось обновить список.' });
        }
      });

      // При открытии кабинета сразу запрашиваем свежий список, чтобы смерть в
      // Hardcore показалась мгновенно, не дожидаясь фонового опроса.
      if (poeState?.account) {
        api.refreshPoe()
          .then((result) => applyPoeState(result))
          .catch(() => {});
      }

      // Уточнение автоматически обнаруженных смертей в Hardcore
      pendingSlot?.addEventListener('submit', async (event) => {
        const pendingForm = event.target.closest('[data-poe-pending]');
        if (!pendingForm) return;
        event.preventDefault();
        const id = pendingForm.dataset.poePending;
        const item = pending.find((entry) => entry.id === id);
        const data = Object.fromEntries(new FormData(pendingForm).entries());
        if (!item?.classId && !data.class) return toast('Выберите класс персонажа.', 'error');
        if (!data.location) return toast('Выберите локацию.', 'error');
        if (!String(data.cause || '').trim()) return toast('Опишите причину смерти.', 'error');
        if (!String(data.killer || '').trim()) return toast('Укажите, кто стал источником смерти.', 'error');

        const submitBtn = pendingForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        try {
          const result = await api.confirmPoeDeath(id, {
            class: item?.classId || data.class,
            location: data.location,
            causeType: data.causeType,
            cause: data.cause,
            killer: data.killer,
            note: data.note || ''
          });
          deaths = [result.death, ...deaths];
          refreshSummary();
          pending = Array.isArray(result.pending) ? result.pending : pending.filter((entry) => entry.id !== id);
          renderPendingPanel();
          toast('Смерть записана в глобальную летопись.', 'success');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          toast(err.message || 'Не удалось сохранить запись.', 'error');
          submitBtn.disabled = false;
        }
      });

      pendingSlot?.addEventListener('click', async (event) => {
        const dismissBtn = event.target.closest('[data-poe-dismiss]');
        if (!dismissBtn) return;
        const id = dismissBtn.dataset.poeDismiss;
        dismissBtn.disabled = true;
        try {
          const result = await api.dismissPoeDeath(id);
          pending = Array.isArray(result.pending) ? result.pending : pending.filter((entry) => entry.id !== id);
          renderPendingPanel();
          toast('Смерть отклонена.', 'info');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          toast(err.message || 'Не удалось отклонить.', 'error');
          dismissBtn.disabled = false;
        }
      });

      // Подсказка причины при выборе известного босса
      killerInput.addEventListener('change', () => {
        const boss = app.bosses?.find((item) => item.name.toLowerCase() === killerInput.value.trim().toLowerCase());
        if (boss) {
          const causeField = form.querySelector('[name="cause"]');
          if (!causeField.value) {
            const first = boss.phases?.[0]?.attacks?.[0]?.name;
            if (first) causeField.value = first;
          }
          form.querySelector('[name="causeType"]').value = 'boss';
        }
      });

      const showError = (message) => {
        errorText.textContent = message;
        error.classList.add('is-visible');
        error.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };

      form.addEventListener('input', () => error.classList.remove('is-visible'));

      const refreshSummary = () => {
        const stats = summaryStats(deaths);
        total.textContent = fmt(stats.total);
        avg.textContent = stats.avg || '—';
        if (stats.last) {
          last.textContent = timeAgo(stats.last.createdAt);
          if (lastSub) lastSub.textContent = stats.last.location;
        } else {
          last.textContent = '—';
          if (lastSub) lastSub.textContent = 'летопись ждёт';
        }
        count.textContent = `${fmt(deaths.length)} записей`;
        body.innerHTML = myTable(deaths);
      };

      body.addEventListener('click', (event) => {
        const row = event.target.closest('[data-death-id]');
        if (!row) return;
        const death = deaths.find((item) => item.id === row.dataset.deathId);
        if (death) openDeathModal(death);
      });

      body.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const row = event.target.closest('tr[data-death-id]');
        if (!row) return;
        event.preventDefault();
        const death = deaths.find((item) => item.id === row.dataset.deathId);
        if (death) openDeathModal(death);
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        if (!String(data.character || '').trim()) return showError('Укажите имя персонажа.');
        if (!data.location) return showError('Выберите локацию из списка.');
        if (!String(data.cause || '').trim()) return showError('Опишите причину смерти.');
        if (!String(data.killer || '').trim()) return showError('Укажите, кто стал источником смерти.');

        submit.disabled = true;
        submitLabel.textContent = 'Вносим…';

        try {
          const result = await api.reportDeath({
            character: data.character,
            class: data.class,
            level: Number(data.level),
            location: data.location,
            causeType: data.causeType,
            cause: data.cause,
            killer: data.killer,
            note: data.note
          });
          deaths = [result.death, ...deaths];
          refreshSummary();
          toast('Смерть записана в глобальную летопись.', 'success');
          form.reset();
          form.querySelector('[name="level"]').value = '1';
          error.classList.remove('is-visible');
        } catch (err) {
          if (err.status === 401) {
            setMe(null);
            navigate('/login?next=account');
            return;
          }
          showError(err.message || 'Не удалось сохранить запись.');
        } finally {
          submit.disabled = false;
          submitLabel.textContent = 'Внести в летопись';
        }
      });

      logout.addEventListener('click', async () => {
        try {
          await api.logout();
        } catch {
          // всё равно выходим локально
        }
        setMe(null);
        toast('Вы вышли из летописи.', 'info');
        navigate('/');
      });
    }
  };
}
