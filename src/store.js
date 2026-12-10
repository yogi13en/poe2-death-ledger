import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEmptyDatabase, SEED_VERSION } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const MAX_DEATHS = Number(process.env.MAX_DEATHS || 8000);

function emptyDb() {
  return createEmptyDatabase();
}

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function normalize(db) {
  const base = emptyDb();
  return {
    ...base,
    ...db,
    users: Array.isArray(db.users) ? db.users : [],
    sessions: db.sessions && typeof db.sessions === 'object' ? db.sessions : {},
    deaths: Array.isArray(db.deaths) ? db.deaths : base.deaths,
    meta: { ...base.meta, ...(db.meta || {}) }
  };
}

function load() {
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = emptyDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded));
    return seeded;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    let db = normalize(parsed);

    if (db.seedVersion !== SEED_VERSION && db.deaths.length === 0) {
      db = emptyDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(db));
    }
    return db;
  } catch (error) {
    const backup = `${DB_FILE}.broken-${Date.now()}`;
    try {
      fs.renameSync(DB_FILE, backup);
    } catch {
      // ignore
    }
    const seeded = emptyDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded));
    return seeded;
  }
}

let db = load();

export function getDb() {
  return db;
}

let saveTimer = null;
let savePending = false;

export function saveNow() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  savePending = false;
  ensureDir();
  const tmp = `${DB_FILE}.tmp`;
  const payload = JSON.stringify(db);
  fs.writeFileSync(tmp, payload);
  fs.renameSync(tmp, DB_FILE);
}

export function save() {
  savePending = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (savePending) saveNow();
  }, 250);
}

export function addDeath(death) {
  db.deaths.unshift(death);
  if (db.deaths.length > MAX_DEATHS) {
    db.deaths.length = MAX_DEATHS;
  }
  save();
  return death;
}

export function isDemoDeath(death) {
  // Реальные записи создаются только авторизованными пользователями,
  // поэтому смерти без userId — это seed/live-демо.
  return Boolean(death) && death.userId == null;
}

export function purgeDemoDeaths() {
  const before = db.deaths.length;
  db.deaths = db.deaths.filter((death) => !isDemoDeath(death));
  const removed = before - db.deaths.length;
  if (removed > 0) {
    db.meta = { ...db.meta, totalSeedDeaths: 0 };
    saveNow();
  }
  return removed;
}

export function findUserByUsername(username) {
  const needle = String(username || '').toLowerCase();
  return db.users.find((user) => user.usernameLower === needle) || null;
}

export function findUserByEmail(email) {
  const needle = String(email || '').toLowerCase();
  return db.users.find((user) => user.emailLower === needle) || null;
}

export function findUserById(id) {
  return db.users.find((user) => user.id === id) || null;
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar || null,
    avatarFile: user.avatarFile || null,
    createdAt: user.createdAt,
    deathsReported: db.deaths.filter((death) => death.userId === user.id).length
  };
}

export function cleanupSessions(now = Date.now()) {
  let changed = false;
  for (const [key, session] of Object.entries(db.sessions)) {
    if (!session || session.expiresAt < now) {
      delete db.sessions[key];
      changed = true;
    }
  }
  if (changed) save();
}

export function statsForUser(userId) {
  const deaths = db.deaths.filter((death) => death.userId === userId);
  const levels = deaths.map((death) => death.level).filter(Number.isFinite);
  return {
    total: deaths.length,
    avgLevel: levels.length
      ? Math.round((levels.reduce((a, b) => a + b, 0) / levels.length) * 10) / 10
      : 0,
    lastDeath: deaths[0] || null
  };
}

process.on('exit', () => {
  if (savePending) saveNow();
});
process.on('SIGINT', () => {
  saveNow();
  process.exit(0);
});
process.on('SIGTERM', () => {
  saveNow();
  process.exit(0);
});

export { DB_FILE, DATA_DIR, MAX_DEATHS };
