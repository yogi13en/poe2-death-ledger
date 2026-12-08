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
  actName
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
                  <span class="char-avatar" style="color:${death.classColor}">${esc(death.character.charAt(0))}</span>
                  <span><span class="char-name">${esc(death.character)}</span><span class="char-class">${esc(death.className)}${death.owner ? ` · ${icon('user', 'icon--sm')} ${esc(death.owner)}` : ''}</span></span>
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

export async function accountView() {
  if (!isAuthed()) return { redirect: '/login?next=account' };

  const [meta, mine] = await Promise.all([ensureMeta(), api.myDeaths(), loadBosses()]);
  let deaths = mine.deaths || [];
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
          <div class="avatar-lg">${esc(app.me.username.charAt(0))}</div>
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
                <input class="input" type="text" name="killer" maxlength="60" placeholder="Count Geonor" list="killer-suggestions" required />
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
