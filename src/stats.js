import { ACTS, CAUSE_TYPES, CLASSES, LOCATIONS } from './game-data.js';
import { BOSS_BY_NAME } from './bosses.js';
import { findUserById } from './store.js';

const CLASS_BY_ID = new Map(CLASSES.map((item) => [item.id, item]));
const LOCATION_BY_NAME = new Map(LOCATIONS.map((item) => [item.name, item]));
const CAUSE_LIST = Object.values(CAUSE_TYPES);

function countBy(items, getKey) {
  const map = new Map();
  for (const item of items) {
    const key = getKey(item);
    if (key === undefined || key === null || key === '') continue;
    map.set(key, (map.get(key) || 0) + 1);
  }
  return map;
}

function percent(value, total) {
  if (!total) return 0;
  return Math.round((value / total) * 1000) / 10;
}

export function presentDeath(death) {
  const cls = CLASS_BY_ID.get(death.class);
  const cause = CAUSE_TYPES[death.causeType];
  const location = LOCATION_BY_NAME.get(death.location);
  const owner = death.userId ? findUserById(death.userId) : null;
  return {
    id: death.id,
    character: death.character,
    classId: death.class,
    className: cls?.name || death.class,
    classColor: cls?.color || '#c8b79b',
    level: death.level,
    act: death.act,
    location: death.location,
    locationLevel: location?.level || null,
    causeType: death.causeType,
    causeLabel: cause?.label || death.causeType,
    causeColor: cause?.color || '#c8b79b',
    cause: death.cause,
    killer: death.killer,
    bossSlug: BOSS_BY_NAME.get(death.killer)?.slug || null,
    note: death.note || '',
    createdAt: death.createdAt,
    ownerId: death.userId || null,
    owner: owner?.username || null,
    ownerAvatar: owner?.avatar || null,
    ownerAvatarFile: owner?.avatarFile || null,
    reported: Boolean(death.userId),
    auto: Boolean(death.auto)
  };
}

export function buildLadder(deaths) {
  const characters = new Map();
  for (const death of deaths) {
    if (!death?.character) continue;
    const key = `${death.userId || 'guest'}::${String(death.character).toLowerCase()}`;
    const time = new Date(death.createdAt).getTime();
    let entry = characters.get(key);
    if (!entry) {
      entry = {
        best: death,
        level: 0,
        deaths: 0,
        lastSeen: death.createdAt
      };
      characters.set(key, entry);
    }
    entry.deaths += 1;
    if (time > new Date(entry.lastSeen).getTime()) entry.lastSeen = death.createdAt;
    const bestTime = new Date(entry.best.createdAt).getTime();
    if (death.level > entry.level || (death.level === entry.level && time > bestTime)) {
      entry.level = death.level;
      entry.best = death;
    }
  }

  const sorted = [...characters.values()].sort(
    (a, b) =>
      b.level - a.level ||
      new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime() ||
      a.best.character.localeCompare(b.best.character, 'ru')
  );

  return {
    total: sorted.length,
    owners: new Set(sorted.map((entry) => entry.best.userId).filter(Boolean)).size,
    items: sorted.map((entry, index) => ({
      rank: index + 1,
      ...presentDeath(entry.best),
      deaths: entry.deaths,
      lastSeen: entry.lastSeen
    }))
  };
}

export function buildStats(deaths, now = Date.now()) {
  const total = deaths.length;
  const dayAgo = now - 86400000;
  const weekAgo = now - 7 * 86400000;
  const recent = deaths
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const today = recent.filter((death) => new Date(death.createdAt).getTime() >= dayAgo).length;
  const week = recent.filter((death) => new Date(death.createdAt).getTime() >= weekAgo).length;

  const killCounts = countBy(
    recent.filter((death) => death.killer !== 'Окружение' && death.killer !== 'Механика'),
    (death) => death.killer
  );

  const topKillers = [...killCounts.entries()]
    .map(([name, count]) => {
      const sample = recent.find((death) => death.killer === name);
      return {
        name,
        count,
        share: percent(count, total),
        causeType: sample?.causeType || 'boss',
        bossSlug: BOSS_BY_NAME.get(name)?.slug || null,
        label: CAUSE_TYPES[sample?.causeType]?.label || 'Противник'
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 10);

  const topBosses = topKillers.filter((item) => item.causeType === 'boss').slice(0, 6);

  const locationCounts = countBy(recent, (death) => death.location);
  const topLocations = [...locationCounts.entries()]
    .map(([name, count]) => {
      const sample = recent.find((death) => death.location === name);
      return {
        name,
        count,
        share: percent(count, total),
        act: sample?.act || 1
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 10);

  const causeCounts = countBy(recent, (death) => death.causeType);
  const byCause = CAUSE_LIST.map((cause) => ({
    ...cause,
    count: causeCounts.get(cause.id) || 0,
    share: percent(causeCounts.get(cause.id) || 0, total)
  }));

  const classCounts = countBy(recent, (death) => death.class);
  const byClass = CLASSES.map((cls) => ({
    ...cls,
    count: classCounts.get(cls.id) || 0,
    share: percent(classCounts.get(cls.id) || 0, total)
  })).sort((a, b) => b.count - a.count);

  const actCounts = countBy(recent, (death) => death.act);
  const byAct = ACTS.map((act) => ({
    ...act,
    count: actCounts.get(act.id) || 0,
    share: percent(actCounts.get(act.id) || 0, total)
  }));

  const timeline = [];
  const dayMs = 86400000;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  for (let offset = 13; offset >= 0; offset -= 1) {
    const from = start.getTime() - offset * dayMs;
    const to = from + dayMs;
    const count = recent.filter((death) => {
      const time = new Date(death.createdAt).getTime();
      return time >= from && time < to;
    }).length;
    const date = new Date(from);
    timeline.push({
      date: date.toISOString().slice(0, 10),
      label: `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`,
      count
    });
  }

  const levels = recent.map((death) => death.level).filter(Number.isFinite);
  const uniqueCharacters = new Set(recent.map((death) => death.character)).size;
  const avgLevel = levels.length
    ? Math.round((levels.reduce((sum, level) => sum + level, 0) / levels.length) * 10) / 10
    : 0;

  const topBoss = topBosses[0] || null;
  const topLocation = topLocations[0] || null;

  return {
    total,
    today,
    week,
    uniqueCharacters,
    avgLevel,
    uniqueUsers: new Set(recent.map((death) => death.userId).filter(Boolean)).size,
    topBoss,
    topLocation,
    topKillers,
    topBosses,
    topLocations,
    byCause,
    byClass,
    byAct,
    timeline,
    recent: recent.slice(0, 12).map(presentDeath)
  };
}

export function filterDeaths(deaths, query = {}) {
  const q = String(query.q || '').trim().toLowerCase();
  const act = Number(query.act);
  const cause = String(query.cause || '').trim();
  const classId = String(query.class || '').trim();
  const sort = String(query.sort || 'newest');
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(48, Math.max(6, Number(query.limit) || 12));

  let items = deaths.slice();

  if (q) {
    items = items.filter((death) => {
      const cls = CLASS_BY_ID.get(death.class);
      const owner = death.userId ? findUserById(death.userId) : null;
      const haystack = [
        death.character,
        owner?.username,
        death.killer,
        death.cause,
        death.location,
        cls?.name,
        CAUSE_TYPES[death.causeType]?.label
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }
  if (Number.isFinite(act) && act > 0) {
    items = items.filter((death) => death.act === act);
  }
  if (cause) {
    items = items.filter((death) => death.causeType === cause);
  }
  if (classId) {
    items = items.filter((death) => death.class === classId);
  }

  const sorters = {
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    levelDesc: (a, b) => b.level - a.level,
    levelAsc: (a, b) => a.level - b.level
  };
  items.sort(sorters[sort] || sorters.newest);

  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, pages);
  const start = (safePage - 1) * limit;

  return {
    items: items.slice(start, start + limit).map(presentDeath),
    total,
    page: safePage,
    pages,
    limit
  };
}

export function bossDeathStats(deaths) {
  const counts = countBy(
    deaths.filter((death) => BOSS_BY_NAME.has(death.killer)),
    (death) => death.killer
  );
  const total = deaths.length;
  const map = {};
  for (const [name, count] of counts.entries()) {
    const boss = BOSS_BY_NAME.get(name);
    map[boss.slug] = {
      deaths: count,
      share: percent(count, total)
    };
  }
  return map;
}

export { CLASS_BY_ID, LOCATION_BY_NAME };
