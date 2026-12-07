import { api } from '../api.js';
import { app, isAuthed, navigate, setMe } from '../state.js';
import { esc, icon, sigil, toast } from '../ui.js';

function safeNext(value) {
  const next = String(value || '').replace(/^#/, '');
  const normalized = next.startsWith('/') ? next : `/${next}`;
  if (['/account', '/stats', '/wiki', '/report'].includes(normalized)) return normalized;
  return '/account';
}

function modeFromPath(path) {
  return path === '/register' ? 'register' : 'login';
}

export async function authView({ path, query }) {
  if (isAuthed()) return { redirect: '/account' };

  const mode = modeFromPath(path);
  const isLogin = mode === 'login';
  const next = safeNext(query.get('next') || '/account');
  const nextQuery = next !== '/account' ? `?next=${encodeURIComponent(next)}` : '';

  const html = `
    <section class="auth-page">
      <div class="container">
        <div class="auth-layout ornate">
          <aside class="auth-side">
            <div class="auth-side-sigil">${sigil('exile-ledger', '#c8a96a')}</div>
            <div class="eyebrow">Death Ledger</div>
            <h2>Каждая смерть<br /><em>оставляет след</em></h2>
            <p>«Тот, кто пережил достаточно смертей, начинает видеть телеграфы раньше, чем они появляются».</p>
            <div class="auth-quote">— наставление старого изгнанника</div>
          </aside>

          <div class="auth-form-wrap">
            <div class="auth-form-head">
              <div class="eyebrow">${isLogin ? 'Возвращение' : 'Новый изгнанник'}</div>
              <h1>${isLogin ? 'Войти в летопись' : 'Создать аккаунт'}</h1>
              <p>${isLogin ? 'Ваши записи и личная статистика ждут вас.' : 'Регистрация занимает меньше времени, чем первый бой с Геонором.'}</p>
            </div>

            <div class="auth-tabs">
              <a class="auth-tab ${isLogin ? 'is-active' : ''}" href="#/login${nextQuery}">Вход</a>
              <a class="auth-tab ${!isLogin ? 'is-active' : ''}" href="#/register${nextQuery}">Регистрация</a>
            </div>

            <form class="auth-form" id="auth-form" novalidate>
              <div class="form-error" id="auth-error" role="alert">
                ${icon('warn')} <span id="auth-error-text"></span>
              </div>

              ${
                isLogin
                  ? `<label class="field">
                      <span class="field-label">Логин или почта</span>
                      <input class="input" type="text" name="identifier" id="auth-identifier" autocomplete="username" placeholder="Vaelthir" required />
                    </label>`
                  : `<label class="field">
                      <span class="field-label">Имя изгнанника <span>3–20 символов</span></span>
                      <input class="input" type="text" name="username" id="auth-username" autocomplete="username" placeholder="Vaelthir" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" required />
                    </label>
                    <label class="field">
                      <span class="field-label">Электронная почта</span>
                      <input class="input" type="email" name="email" id="auth-email" autocomplete="email" placeholder="exile@wraeclast.gg" maxlength="120" required />
                    </label>`
              }

              <label class="field">
                <span class="field-label">Пароль <span>${isLogin ? '' : 'минимум 8 символов'}</span></span>
                <input class="input" type="password" name="password" id="auth-password" autocomplete="${isLogin ? 'current-password' : 'new-password'}" placeholder="••••••••" minlength="${isLogin ? 1 : 8}" maxlength="72" required />
              </label>

              ${
                !isLogin
                  ? `<label class="field">
                      <span class="field-label">Повторите пароль</span>
                      <input class="input" type="password" name="confirm" id="auth-confirm" autocomplete="new-password" placeholder="••••••••" minlength="8" maxlength="72" required />
                    </label>`
                  : ''
              }

              <button class="btn btn-primary btn-block" type="submit" id="auth-submit">
                ${isLogin ? icon('user') : icon('plus')}
                <span>${isLogin ? 'Войти' : 'Зарегистрироваться'}</span>
              </button>

              <p class="form-note">${isLogin ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}<a href="#/${isLogin ? 'register' : 'login'}${nextQuery}">${isLogin ? 'Создайте его' : 'Войдите'}</a>. Нажимая кнопку, вы соглашаетесь с тем, что летопись — фанатский проект.</p>
            </form>

            <div class="auth-divider">Зачем регистрироваться</div>
            <ul class="auth-benefits">
              <li>${icon('check')} Личная летопись смертей и статистика по уровням</li>
              <li>${icon('check')} Возможность дополнять глобальную статистику</li>
              <li>${icon('check')} Никакого спама: только записи, которые вы добавите сами</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    title: isLogin ? 'Вход' : 'Регистрация',
    mount(root) {
      const form = root.querySelector('#auth-form');
      const error = root.querySelector('#auth-error');
      const errorText = root.querySelector('#auth-error-text');
      const submit = root.querySelector('#auth-submit');
      const submitLabel = submit.querySelector('span');
      const identifier = root.querySelector('#auth-identifier');
      const username = root.querySelector('#auth-username');
      const email = root.querySelector('#auth-email');
      const password = root.querySelector('#auth-password');
      const confirm = root.querySelector('#auth-confirm');

      const showError = (message) => {
        errorText.textContent = message;
        error.classList.add('is-visible');
      };

      const clearError = () => error.classList.remove('is-visible');

      [identifier, username, email, password, confirm].forEach((input) => {
        input?.addEventListener('input', clearError);
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearError();

        if (isLogin) {
          if (!identifier.value.trim() || !password.value) {
            showError('Введите логин и пароль.');
            return;
          }
        } else {
          if (!/^[A-Za-z0-9_]{3,20}$/.test(username.value.trim())) {
            showError('Имя: 3–20 символов, только латиница, цифры и подчёркивание.');
            username.focus();
            return;
          }
          if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email.value.trim())) {
            showError('Укажите корректный адрес электронной почты.');
            email.focus();
            return;
          }
          if (password.value.length < 8) {
            showError('Пароль должен содержать минимум 8 символов.');
            password.focus();
            return;
          }
          if (password.value !== confirm.value) {
            showError('Пароли не совпадают.');
            confirm.focus();
            return;
          }
        }

        submit.disabled = true;
        submitLabel.textContent = isLogin ? 'Входим…' : 'Создаём…';

        try {
          const data = isLogin
            ? await api.login({ identifier: identifier.value.trim(), password: password.value })
            : await api.register({
                username: username.value.trim(),
                email: email.value.trim(),
                password: password.value
              });
          setMe(data.user);
          toast(isLogin ? `С возвращением, ${data.user.username}.` : `Аккаунт ${data.user.username} создан.`, 'success');
          navigate(next);
        } catch (err) {
          showError(err.message || 'Не удалось выполнить запрос.');
          submit.disabled = false;
          submitLabel.textContent = isLogin ? 'Войти' : 'Зарегистрироваться';
        }
      });
    }
  };
}
