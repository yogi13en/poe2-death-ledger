export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, signal } = options;
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      signal
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Нет связи с сервером летописи. Проверьте подключение.', 0);
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(data?.error || `Ошибка сервера (${response.status})`, response.status);
  }
  return data;
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),

  meta: () => request('/api/meta'),
  me: () => request('/api/auth/me'),
  stats: () => request('/api/stats'),
  ladder: () => request('/api/ladder'),
  deaths: (params = {}, signal) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== '' && value !== undefined && value !== null) search.set(key, value);
    }
    const qs = search.toString();
    return request(`/api/deaths${qs ? `?${qs}` : ''}`, { signal });
  },
  bosses: () => request('/api/bosses'),
  boss: (slug) => request(`/api/bosses/${encodeURIComponent(slug)}`),
  bonuses: () => request('/api/bonuses'),
  myBonuses: () => request('/api/auth/bonuses'),
  setBonus: (id, done) => request('/api/auth/bonuses', { method: 'POST', body: { id, done } }),
  resetBonuses: () => request('/api/auth/bonuses', { method: 'POST', body: { action: 'reset' } }),
  poe: () => request('/api/auth/poe'),
  linkPoe: (account) => request('/api/auth/poe', { method: 'POST', body: { account } }),
  refreshPoe: () => request('/api/auth/poe', { method: 'POST', body: { action: 'refresh' } }),
  unlinkPoe: () => request('/api/auth/poe', { method: 'POST', body: { action: 'unlink' } }),
  removePoeCharacter: (name, league) =>
    request('/api/auth/poe/characters', { method: 'POST', body: { name, league } }),
  confirmPoeDeath: (id, payload) =>
    request('/api/auth/poe/deaths', { method: 'POST', body: { id, action: 'confirm', ...payload } }),
  dismissPoeDeath: (id) =>
    request('/api/auth/poe/deaths', { method: 'POST', body: { id, action: 'dismiss' } }),
  myDeaths: () => request('/api/me/deaths'),
  reportDeath: (payload) => request('/api/deaths', { method: 'POST', body: payload }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST', body: {} }),
  setAvatar: (avatar) => request('/api/auth/avatar', { method: 'POST', body: { avatar } }),
  setAvatarUpload: (data) => request('/api/auth/avatar/upload', { method: 'POST', body: { data } })
};
