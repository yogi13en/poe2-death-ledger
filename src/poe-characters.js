import { CLASSES } from './game-data.js';

// Публичный список персонажей poe.ninja. Официальный OAuth-API GGG
// временно не принимает новые приложения, поэтому используем этот источник.
const API_BASE = 'https://poe.ninja/poe2/api/profile/characters';
const USER_AGENT = 'PoE2DeathLedger/1.0 (+https://tqbf.alwaysdata.net)';
const REQUEST_TIMEOUT = 12000;
const CACHE_TTL = 5 * 60 * 1000;

const CLASS_BY_NAME = new Map(CLASSES.map((cls) => [cls.name.toLowerCase(), cls.id]));

// Названия вознесений → базовый класс персонажа.
const ASCENDANCY_CLASS = {
  titan: 'warrior',
  warbringer: 'warrior',
  'smith of kitava': 'warrior',
  deadeye: 'ranger',
  pathfinder: 'ranger',
  amazon: 'huntress',
  'spirit walker': 'huntress',
  ritualist: 'huntress',
  'martial artist': 'monk',
  invoker: 'monk',
  'acolyte of chayula': 'monk',
  infernalist: 'witch',
  'blood mage': 'witch',
  lich: 'witch',
  'abyssal lich': 'witch',
  stormweaver: 'sorceress',
  chronomancer: 'sorceress',
  'disciple of varashta': 'sorceress',
  tactician: 'mercenary',
  witchhunter: 'mercenary',
  'gemling legionnaire': 'mercenary',
  oracle: 'druid',
  shaman: 'druid'
};

const cache = new Map();

export class PoeImportError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'PoeImportError';
    this.status = status;
  }
}

export function resolveClass(label) {
  if (!label) return null;
  const key = String(label).trim().toLowerCase();
  return CLASS_BY_NAME.get(key) || ASCENDANCY_CLASS[key] || null;
}

export function normalizeAccount(raw) {
  const original = String(raw ?? '').trim();
  if (!original) return null;

  let value = original;
  if (/^https?:\/\//i.test(value)) {
    value = value
      .replace(/^https?:\/\/[^/]+\/(?:poe2\/profile|account\/view-profile)\//i, '')
      .replace(/[?#].*$/, '')
      .replace(/\/+$/, '');
  }
  value = value.replace(/%23/gi, '#').trim();

  if (!value.includes('#') && /-\d{2,5}$/.test(value)) {
    value = value.replace(/-(\d{2,5})$/, '#$1');
  }

  const match = value.match(/^([A-Za-z0-9_]{2,32})#(\d{2,5})$/);
  if (!match) return null;
  return {
    name: match[1],
    discriminator: match[2],
    tag: `${match[1]}#${match[2]}`
  };
}

function presentCharacter(raw) {
  const className = raw?.className ? String(raw.className) : null;
  return {
    name: String(raw.name),
    level: Number(raw.level) || 0,
    className,
    classId: resolveClass(className),
    league: raw.league ? String(raw.league) : '',
    leagueUrl: raw.leagueUrl ? String(raw.leagueUrl) : '',
    current: Boolean(raw.isCurrent),
    updatedAt: raw.updated || null
  };
}

export async function fetchCharacters(account, { force = false } = {}) {
  if (!account) throw new PoeImportError('Укажите ник вида Name#1234.', 400);
  const key = account.tag.toLowerCase();
  const cached = cache.get(key);
  if (!force && cached && Date.now() - cached.at < CACHE_TTL) return cached.characters;

  const slug = encodeURIComponent(`${account.name}-${account.discriminator}`);
  let response;
  try {
    // Версия 0 отдаёт актуальный список персонажей (старые версии — это
    // исторические снимки, в которых часть персонажей может отсутствовать).
    response = await fetch(`${API_BASE}/${slug}/0`, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT)
    });
  } catch {
    if (cached) return cached.characters;
    throw new PoeImportError('Не удалось связаться с poe.ninja. Попробуйте позже.', 502);
  }

  if (response.status === 404) {
    throw new PoeImportError(
      'Аккаунт не найден. Проверьте ник и дискриминатор — например, Name#1234.',
      404
    );
  }
  if (response.status === 401) {
    throw new PoeImportError(
      'Профиль скрыт в настройках Path of Exile. Откройте его, чтобы загрузить персонажей.',
      401
    );
  }
  if (!response.ok) {
    if (cached) return cached.characters;
    throw new PoeImportError(`poe.ninja ответил кодом ${response.status}. Попробуйте позже.`, 502);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new PoeImportError('poe.ninja вернул некорректный ответ.', 502);
  }
  if (!Array.isArray(data)) {
    throw new PoeImportError('poe.ninja вернул некорректный ответ.', 502);
  }

  const characters = data
    .filter((raw) => raw && typeof raw.name === 'string' && raw.name.trim())
    .map(presentCharacter)
    .sort(
      (a, b) =>
        Number(b.current) - Number(a.current) ||
        b.level - a.level ||
        a.name.localeCompare(b.name, 'ru')
    );

  cache.set(key, { at: Date.now(), characters });
  return characters;
}

export function clearCharactersCache(account) {
  if (!account) return;
  cache.delete(account.tag.toLowerCase());
}

// Лига считается хардкорной, если в названии есть «Hardcore» или «HC»
// (Hardcore, Hardcore SSF, HC SSF Covens и т.п.).
export function isHardcoreLeague(league) {
  if (!league) return false;
  const value = String(league);
  return /hardcore/i.test(value) || /\bHC\b/i.test(value);
}

// Сравнивает прошлый снимок хардкорных персонажей со свежим списком.
// `grace` — сколько подряд опросов персонаж может отсутствовать, прежде чем
// он будет признан умершим (по умолчанию 1 — фиксируем сразу).
export function diffHardcore(prevWatch, characters, grace = 1) {
  const previous = prevWatch && typeof prevWatch === 'object' ? prevWatch : {};
  const seen = new Set();
  const watch = {};
  const candidates = [];
  const now = new Date().toISOString();

  for (const character of characters || []) {
    if (!character?.name || !isHardcoreLeague(character.league)) continue;
    const key = `${character.name}|${character.league}`;
    seen.add(key);
    const existing = previous[key];
    watch[key] = {
      name: character.name,
      classId: character.classId || null,
      className: character.className || null,
      level: character.level || 0,
      league: character.league,
      seenAt: existing?.seenAt || now,
      misses: 0
    };
  }

  for (const [key, info] of Object.entries(previous)) {
    if (seen.has(key)) continue;
    const misses = (info.misses || 0) + 1;
    if (misses >= grace) {
      candidates.push({ ...info, key, detectedAt: now });
    } else {
      watch[key] = { ...info, misses };
    }
  }

  return { candidates, watch };
}
