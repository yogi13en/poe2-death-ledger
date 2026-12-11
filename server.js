import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  hashPassword,
  hashToken,
  newSession,
  uid,
  verifyPassword
} from './src/auth.js';
import {
  addDeath,
  cleanupSessions,
  DATA_DIR,
  findUserByEmail,
  findUserById,
  findUserByUsername,
  getDb,
  publicUser,
  purgeDemoDeaths,
  save,
  saveNow,
  statsForUser
} from './src/store.js';
import { ACTS, CAUSE_TYPES, CLASSES, LOCATIONS } from './src/game-data.js';
import { BOSSES, BOSS_BY_SLUG } from './src/bosses.js';
import { BONUS_BY_ID, BONUS_GROUPS, BONUS_TOTAL, BONUSES } from './src/bonuses.js';
import { diffHardcore, fetchCharacters, normalizeAccount, PoeImportError } from './src/poe-characters.js';
import { bossDeathStats, buildLadder, buildStats, filterDeaths, presentDeath } from './src/stats.js';
import { generateLiveDeath } from './src/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.IP || process.env.HOST || '0.0.0.0';
const SIMULATE = process.env.SIMULATE === '1';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data:",
      "media-src 'self'",
      "connect-src 'self'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ')
  );
  next();
});

app.use((req, res, next) => {
  // Маршрут загрузки аватарки обрабатывает своё тело отдельно (большой лимит).
  if (req.path === '/api/auth/avatar/upload') return next();
  return express.json({ limit: '32kb' })(req, res, next);
});

function parseCookies(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) cookies[key] = decodeURIComponent(value);
  }
  return cookies;
}

function isSecure(req) {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req, res, token) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE}`
  ];
  if (isSecure(req)) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isSecure(req)) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

function currentSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const key = hashToken(token);
  const db = getDb();
  const session = db.sessions[key];
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    delete db.sessions[key];
    save();
    return null;
  }
  const user = findUserById(session.userId);
  if (!user) {
    delete db.sessions[key];
    save();
    return null;
  }
  return { key, session, user };
}

app.use((req, res, next) => {
  req.current = currentSession(req);
  req.user = req.current?.user || null;
  next();
});

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === req.get('host');
  } catch {
    return false;
  }
}

app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && !sameOrigin(req)) {
    return res.status(403).json({ error: 'Запрос отклонён: неверный источник.' });
  }
  next();
});

const buckets = new Map();

function rateLimit({ windowMs, max, keyPrefix = '' }) {
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      const retry = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader('Retry-After', retry);
      return res.status(429).json({
        error: `Слишком много попыток. Повторите через ${retry} сек.`
      });
    }
    next();
  };
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(key);
  }
  cleanupSessions(now);
}, 60000).unref();

const loginLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 12, keyPrefix: 'login' });
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 8, keyPrefix: 'register' });
const deathLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 30, keyPrefix: 'death' });
const poeImportLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, keyPrefix: 'poe-import' });

function clean(value, maxLength) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email) && email.length <= 120;
}

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const CHARACTER_RE = /^[\p{L}\p{N}_'\- ]{2,24}$/u;

// Идентификаторы предустановленных аватарок (совпадает с AVATARS в public/js/ui.js)
const AVATAR_IDS = new Set([
  'gold', 'ember', 'blood', 'wolf', 'filth', 'storm',
  'frost', 'night', 'plague', 'iron', 'thorn', 'void'
]);

// Хранение пользовательских аватарок-загрузок
const AVATAR_DIR = path.join(DATA_DIR, 'avatars');
const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2 МБ
const AVATAR_FILE_RE = /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/;
const AVATAR_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif'
};

function detectImageType(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 6 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return 'gif';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function removeAvatarFile(user) {
  if (!user?.avatarFile) return;
  try {
    const filePath = path.join(AVATAR_DIR, user.avatarFile);
    if (filePath.startsWith(AVATAR_DIR)) fs.unlinkSync(filePath);
  } catch {
    // файла нет или удалить не удалось — не критично
  }
  user.avatarFile = null;
}

// ---------- auth ----------

app.post('/api/auth/register', registerLimiter, async (req, res, next) => {
  try {
    const username = clean(req.body?.username, 20);
    const email = clean(req.body?.email, 120).toLowerCase();
    const password = String(req.body?.password || '');

    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({
        error: 'Имя пользователя: 3–20 символов, только латиница, цифры и подчёркивание.'
      });
    }
    if (!validEmail(email)) {
      return res.status(400).json({ error: 'Укажите корректный адрес электронной почты.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Пароль должен содержать минимум 8 символов.' });
    }
    if (password.length > 72) {
      return res.status(400).json({ error: 'Пароль слишком длинный (максимум 72 символа).' });
    }
    if (findUserByUsername(username)) {
      return res.status(409).json({ error: 'Это имя уже занято.' });
    }
    if (findUserByEmail(email)) {
      return res.status(409).json({ error: 'Аккаунт с такой почтой уже существует.' });
    }

    const now = new Date().toISOString();
    const user = {
      id: uid('usr_'),
      username,
      usernameLower: username.toLowerCase(),
      email,
      emailLower: email,
      passwordHash: await hashPassword(password),
      createdAt: now,
      lastLoginAt: now,
      bonuses: [],
      poeAccount: null,
      pendingDeaths: []
    };

    const db = getDb();
    db.users.push(user);
    const session = newSession();
    db.sessions[session.key] = { userId: user.id, expiresAt: session.expiresAt, createdAt: now };
    save();
    setSessionCookie(req, res, session.token);

    res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const identifier = clean(req.body?.identifier, 120);
    const password = String(req.body?.password || '');
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Введите логин и пароль.' });
    }

    const user =
      findUserByUsername(identifier) ||
      findUserByEmail(identifier) ||
      null;

    if (!user) {
      await new Promise((resolve) => setTimeout(resolve, 160));
      return res.status(401).json({ error: 'Неверный логин или пароль.' });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      await new Promise((resolve) => setTimeout(resolve, 160));
      return res.status(401).json({ error: 'Неверный логин или пароль.' });
    }

    const db = getDb();
    const session = newSession();
    db.sessions[session.key] = {
      userId: user.id,
      expiresAt: session.expiresAt,
      createdAt: new Date().toISOString()
    };
    user.lastLoginAt = new Date().toISOString();
    if (req.current?.key) delete db.sessions[req.current.key];
    save();
    setSessionCookie(req, res, session.token);
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/logout', (req, res) => {
  const db = getDb();
  if (req.current?.key) {
    delete db.sessions[req.current.key];
    save();
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.post('/api/auth/avatar', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });
  const value = req.body?.avatar;
  if (value == null || value === '') {
    req.user.avatar = null;
    removeAvatarFile(req.user);
  } else if (typeof value === 'string' && AVATAR_IDS.has(value)) {
    removeAvatarFile(req.user);
    req.user.avatar = value;
  } else {
    return res.status(400).json({ error: 'Неизвестная аватарка.' });
  }
  save();
  res.json({ user: publicUser(req.user) });
});

app.post('/api/auth/avatar/upload', express.json({ limit: '3mb' }), (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });
  const data = req.body?.data;
  if (typeof data !== 'string') {
    return res.status(400).json({ error: 'Изображение не передано.' });
  }

  let buffer;
  try {
    buffer = Buffer.from(data, 'base64');
  } catch {
    return res.status(400).json({ error: 'Некорректные данные изображения.' });
  }
  if (!buffer.length) return res.status(400).json({ error: 'Изображение пустое.' });
  if (buffer.length > AVATAR_MAX_BYTES) {
    return res.status(413).json({ error: 'Изображение больше 2 МБ.' });
  }

  const type = detectImageType(buffer);
  if (!type) {
    return res.status(400).json({ error: 'Поддерживаются только PNG, JPEG, WebP или GIF.' });
  }

  try {
    fs.mkdirSync(AVATAR_DIR, { recursive: true });
  } catch {
    return res.status(500).json({ error: 'Не удалось подготовить хранилище аватарок.' });
  }

  removeAvatarFile(req.user);

  const filename = `${req.user.id}_${Date.now()}.${type}`;
  const filePath = path.join(AVATAR_DIR, filename);
  try {
    fs.writeFileSync(filePath, buffer);
  } catch {
    return res.status(500).json({ error: 'Не удалось сохранить аватарку.' });
  }

  req.user.avatar = null;
  req.user.avatarFile = filename;
  save();
  res.json({ user: publicUser(req.user) });
});

app.get('/avatars/:file', (req, res) => {
  const file = req.params.file;
  if (!AVATAR_FILE_RE.test(file)) return res.status(404).end();
  const filePath = path.join(AVATAR_DIR, file);
  if (!filePath.startsWith(AVATAR_DIR)) return res.status(404).end();
  const ext = file.split('.').pop();
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(AVATAR_MIME[ext] || 'application/octet-stream');
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) res.status(404).end();
  });
});

app.get('/api/bonuses', (req, res) => {
  const groups = BONUS_GROUPS.map((group) => ({
    ...group,
    items: BONUSES.filter((bonus) => bonus.act === group.id)
  }));
  res.json({ groups, total: BONUS_TOTAL });
});

app.get('/api/auth/bonuses', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });
  const done = Array.isArray(req.user.bonuses) ? req.user.bonuses.filter((id) => BONUS_BY_ID.has(id)) : [];
  res.json({ done, total: BONUS_TOTAL });
});

app.post('/api/auth/bonuses', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });

  if (req.body?.action === 'reset') {
    req.user.bonuses = [];
    save();
    return res.json({ done: [], total: BONUS_TOTAL });
  }

  const id = String(req.body?.id || '');
  if (!BONUS_BY_ID.has(id)) {
    return res.status(400).json({ error: 'Неизвестный бонус.' });
  }

  const done = new Set(Array.isArray(req.user.bonuses) ? req.user.bonuses : []);
  const value = req.body?.done === undefined ? !done.has(id) : Boolean(req.body.done);
  if (value) done.add(id);
  else done.delete(id);

  req.user.bonuses = [...done].filter((bonusId) => BONUS_BY_ID.has(bonusId));
  save();
  res.json({ done: req.user.bonuses, total: BONUS_TOTAL });
});

// ---------- персонажи Path of Exile ----------

function poeCharacterKey(character) {
  return `${character?.name ?? ''}|${character?.league ?? ''}`;
}

function poeHiddenSet(user) {
  return new Set(Array.isArray(user.poeAccount?.hidden) ? user.poeAccount.hidden : []);
}

function poeAccountView(user) {
  const saved = user.poeAccount;
  const pending = Array.isArray(user.pendingDeaths) ? user.pendingDeaths : [];
  if (!saved) {
    return { account: null, characters: [], updatedAt: null, pending, source: 'poe.ninja' };
  }
  const hidden = poeHiddenSet(user);
  const characters = (Array.isArray(saved.characters) ? saved.characters : []).filter(
    (character) => !hidden.has(poeCharacterKey(character))
  );
  return {
    account: saved.tag || null,
    characters,
    updatedAt: saved.updatedAt || null,
    pending,
    source: 'poe.ninja'
  };
}

// Обновляет список персонажей и снимок хардкорных персонажей. Исчезнувшие
// HC-персонажи помещаются в очередь «уточнить детали смерти».
function applyPoeFetch(user, account, characters) {
  const hidden = poeHiddenSet(user);
  const visible = (characters || []).filter((character) => !hidden.has(poeCharacterKey(character)));
  const prevWatch = user.poeAccount?.watch;
  // Пустой список при непустом снимке — почти всегда признак того, что poe.ninja
  // временно не отдал данные. Не считаем это массовой смертью персонажей.
  if ((!visible || visible.length === 0) && prevWatch && Object.keys(prevWatch).length > 0) {
    return;
  }
  const { candidates, watch } = diffHardcore(prevWatch, visible, POE_DEATH_GRACE);
  const pending = Array.isArray(user.pendingDeaths) ? user.pendingDeaths : [];
  for (const candidate of candidates) {
    if (pending.some((item) => item.key === candidate.key)) continue;
    pending.push({
      id: uid('poe_'),
      key: candidate.key,
      character: candidate.name,
      classId: candidate.classId,
      className: candidate.className,
      level: candidate.level,
      league: candidate.league,
      detectedAt: candidate.detectedAt
    });
  }
  user.pendingDeaths = pending;
  user.poeAccount = {
    ...user.poeAccount,
    tag: account.tag,
    name: account.name,
    discriminator: account.discriminator,
    characters: visible,
    watch,
    updatedAt: new Date().toISOString()
  };
  save();
}

app.get('/api/auth/poe', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });
  res.json(poeAccountView(req.user));
});

app.post('/api/auth/poe', poeImportLimiter, async (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });

  try {
    const action = String(req.body?.action || '');

    if (action === 'unlink') {
      req.user.poeAccount = null;
      save();
      return res.json(poeAccountView(req.user));
    }

    if (action === 'refresh') {
      const account = normalizeAccount(req.user.poeAccount?.tag);
      if (!account) {
        return res.status(400).json({ error: 'Аккаунт Path of Exile не привязан.' });
      }
      const characters = await fetchCharacters(account, { force: true });
      applyPoeFetch(req.user, account, characters);
      return res.json(poeAccountView(req.user));
    }

    const account = normalizeAccount(req.body?.account);
    if (!account) {
      return res.status(400).json({ error: 'Укажите ник вида Name#1234.' });
    }

    const characters = await fetchCharacters(account, { force: true });
    applyPoeFetch(req.user, account, characters);
    res.json(poeAccountView(req.user));
  } catch (error) {
    if (error instanceof PoeImportError) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
});

// Убрать персонажа из профиля (не трогая записи о смертях в летописи).
app.post('/api/auth/poe/characters', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });

  const name = clean(req.body?.name, 24);
  const league = clean(req.body?.league, 60);
  if (!name) {
    return res.status(400).json({ error: 'Укажите имя персонажа.' });
  }
  const saved = req.user.poeAccount;
  if (!saved) {
    return res.status(400).json({ error: 'Аккаунт Path of Exile не привязан.' });
  }

  const key = `${name}|${league}`;
  const hidden = new Set(Array.isArray(saved.hidden) ? saved.hidden : []);
  hidden.add(key);
  saved.hidden = [...hidden];

  if (Array.isArray(saved.characters)) {
    saved.characters = saved.characters.filter((character) => poeCharacterKey(character) !== key);
  }
  if (saved.watch && typeof saved.watch === 'object') {
    delete saved.watch[key];
  }
  save();
  res.json(poeAccountView(req.user));
});

// Подтверждение или отклонение автоматически обнаруженной смерти.
app.post('/api/auth/poe/deaths', deathLimiter, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });

  const id = clean(req.body?.id, 40);
  const action = String(req.body?.action || '');
  const pending = Array.isArray(req.user.pendingDeaths) ? req.user.pendingDeaths : [];
  const index = pending.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Запись о смерти не найдена.' });
  }
  const item = pending[index];

  if (action === 'dismiss') {
    pending.splice(index, 1);
    save();
    return res.json({ pending: poeAccountView(req.user).pending });
  }

  const check = validateDeathInput({
    character: item.character,
    class: clean(req.body?.class, 32) || item.classId,
    level: item.level,
    location: req.body?.location,
    causeType: req.body?.causeType,
    cause: req.body?.cause,
    killer: req.body?.killer,
    note: req.body?.note
  });
  if (check.error) {
    return res.status(400).json({ error: check.error });
  }

  const death = createDeathRecord(req.user.id, check.value, { auto: true });
  addDeath(death);
  pending.splice(index, 1);
  save();
  res.status(201).json({ death: presentDeath(death), pending: poeAccountView(req.user).pending });
});

// ---------- фоновый опрос привязанных аккаунтов ----------

const POE_POLL_MS = Number(process.env.POE_POLL_MS) || 60 * 1000;
const POE_DEATH_GRACE = Number(process.env.POE_DEATH_GRACE) || 1;

let poePolling = false;
async function pollHardcoreDeaths() {
  if (poePolling) return;
  poePolling = true;
  try {
    const users = getDb().users.filter((user) => user.poeAccount?.tag);
    for (const user of users) {
      const account = normalizeAccount(user.poeAccount.tag);
      if (!account) continue;
      try {
        const characters = await fetchCharacters(account, { force: true });
        applyPoeFetch(user, account, characters);
      } catch (error) {
        // Временно недоступный аккаунт пропускаем — попробуем в следующем цикле.
        if (!(error instanceof PoeImportError)) console.error('[poe-poll]', error);
      }
      await new Promise((resolve) => setTimeout(resolve, 1200).unref());
    }
  } finally {
    poePolling = false;
  }
}

// ---------- stats ----------

app.get('/api/stats', (req, res) => {
  res.json(buildStats(getDb().deaths));
});

app.get('/api/ladder', (req, res) => {
  res.json(buildLadder(getDb().deaths));
});

app.get('/api/deaths', (req, res) => {
  res.json(filterDeaths(getDb().deaths, req.query));
});

app.get('/api/me/deaths', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Требуется вход.' });
  const deaths = getDb()
    .deaths.filter((death) => death.userId === req.user.id)
    .map(presentDeath);
  res.json({ deaths, stats: statsForUser(req.user.id) });
});

function validateDeathInput(body) {
  const character = clean(body?.character, 24);
  const classId = clean(body?.class, 32);
  const level = Number(body?.level);
  const locationName = clean(body?.location, 60);
  const causeType = clean(body?.causeType, 20);
  const cause = clean(body?.cause, 80);
  const killer = clean(body?.killer, 60);
  const note = clean(body?.note, 240);

  if (!CHARACTER_RE.test(character)) {
    return { error: 'Имя персонажа: 2–24 символа (буквы, цифры, пробел, дефис, апостроф).' };
  }
  if (!CLASSES.some((item) => item.id === classId)) {
    return { error: 'Выберите класс персонажа.' };
  }
  if (!Number.isInteger(level) || level < 1 || level > 100) {
    return { error: 'Уровень должен быть от 1 до 100.' };
  }
  const location = LOCATIONS.find((item) => item.name === locationName);
  if (!location) {
    return { error: 'Выберите локацию из списка.' };
  }
  if (!CAUSE_TYPES[causeType]) {
    return { error: 'Выберите тип причины смерти.' };
  }
  if (cause.length < 2) {
    return { error: 'Опишите причину смерти (минимум 2 символа).' };
  }
  if (killer.length < 2) {
    return { error: 'Укажите, кто или что стало источником смерти.' };
  }

  return { value: { character, classId, level, location, causeType, cause, killer, note } };
}

function createDeathRecord(userId, values, { auto = false } = {}) {
  const { character, classId, level, location, causeType, cause, killer, note } = values;
  return {
    id: uid('dth_'),
    character,
    class: classId,
    level,
    act: location.act,
    location: location.name,
    causeType,
    cause,
    killer,
    note,
    auto,
    userId,
    createdAt: new Date().toISOString()
  };
}

app.post('/api/deaths', deathLimiter, (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Войдите, чтобы добавить запись в летопись.' });
  }

  const check = validateDeathInput(req.body);
  if (check.error) {
    return res.status(400).json({ error: check.error });
  }

  const now = Date.now();
  const reportCount = getDb().deaths.filter(
    (death) => death.userId === req.user.id && now - new Date(death.createdAt).getTime() < 3600000
  ).length;
  if (reportCount >= 25) {
    return res.status(429).json({ error: 'Слишком много записей за час. Дайте летописи остыть.' });
  }

  const death = createDeathRecord(req.user.id, check.value);
  addDeath(death);
  res.status(201).json({ death: presentDeath(death) });
});

// ---------- wiki ----------

function bossesWithStats() {
  const deaths = getDb().deaths;
  const stats = bossDeathStats(deaths);
  return BOSSES.map((boss) => ({
    ...boss,
    stats: stats[boss.slug] || { deaths: 0, share: 0 }
  }));
}

app.get('/api/bosses', (req, res) => {
  res.json({ bosses: bossesWithStats() });
});

app.get('/api/bosses/:slug', (req, res) => {
  const boss = bossesWithStats().find((item) => item.slug === req.params.slug);
  if (!boss) return res.status(404).json({ error: 'Босс не найден.' });
  res.json({ boss });
});

app.get('/api/meta', (req, res) => {
  res.json({
    classes: CLASSES,
    acts: ACTS,
    causes: Object.values(CAUSE_TYPES),
    locations: LOCATIONS,
    simulate: SIMULATE,
    version: '1.0.0',
    generatedAt: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, uptime: Math.round(process.uptime()), deaths: getDb().deaths.length });
});

// ---------- static ----------

const publicDir = path.join(__dirname, 'public');
const REVALIDATE_ASSET = /\.(?:html|js|css)$/i;
app.use(
  express.static(publicDir, {
    setHeaders(res, filePath) {
      if (REVALIDATE_ASSET.test(filePath)) {
        // JS/CSS меняются при деплое. no-store не даёт браузеру держать
        // старые ES-модули в памяти и показывать 404 на новых маршрутах.
        res.setHeader('Cache-Control', 'no-store');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    }
  })
);

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Метод API не найден.' });
});

app.use((error, req, res, next) => {
  console.error('[server]', error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

if (process.env.PURGE_DEMO === '1') {
  const removed = purgeDemoDeaths();
  console.log(`  удалено демо-записей: ${removed}`);
}

const server = app.listen(PORT, HOST, () => {
  console.log(`✦ Death Ledger запущен на http://${HOST}:${PORT}`);
  console.log(`  записей в летописи: ${getDb().deaths.length}`);
  console.log(`  симуляция глобальных смертей: ${SIMULATE ? 'вкл' : 'выкл'}`);
});

if (SIMULATE) {
  const tick = () => {
    const delay = 22000 + Math.random() * 26000;
    setTimeout(() => {
      try {
        addDeath(generateLiveDeath());
      } catch (error) {
        console.error('[simulate]', error);
      }
      tick();
    }, delay).unref();
  };
  tick();
}

// Отслеживание смертей в Hardcore: первый опрос через 15 секунд после старта,
// далее — по интервалу POE_POLL_MS (по умолчанию 60 секунд).
setTimeout(() => {
  pollHardcoreDeaths().catch(() => {});
}, 15 * 1000).unref();
setInterval(() => {
  pollHardcoreDeaths().catch(() => {});
}, POE_POLL_MS).unref();

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 4000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
