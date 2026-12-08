import {
  ACTS,
  ACT_LEVELS,
  BOSS_DEATH_CAUSES,
  CAUSE_TYPES,
  CLASSES,
  DEATH_NOTES,
  ENVIRONMENT_CAUSES,
  LOCATIONS,
  MECHANIC_CAUSES,
  NAME_PREFIXES,
  NAME_SUFFIXES,
  NAME_TITLES,
  RARE_CAUSES,
  RARE_KILLERS
} from './game-data.js';
import { BOSSES } from './bosses.js';

export const SEED_VERSION = 3;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function weightedPick(rng, list, weightKey = 'weight') {
  const total = list.reduce((sum, item) => sum + (item[weightKey] || 1), 0);
  let roll = rng() * total;
  for (const item of list) {
    roll -= item[weightKey] || 1;
    if (roll <= 0) return item;
  }
  return list[list.length - 1];
}

function randomInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function makeCharacterName(rng) {
  const base = `${pick(rng, NAME_PREFIXES)}${pick(rng, NAME_SUFFIXES)}`;
  const roll = rng();
  if (roll < 0.12) return `${base}_${pick(rng, NAME_TITLES)}`;
  if (roll < 0.2) return `${base}${randomInt(rng, 2, 97)}`;
  if (roll < 0.26) {
    return `${pick(rng, NAME_PREFIXES)}${pick(rng, NAME_SUFFIXES)}${pick(rng, NAME_SUFFIXES)}`;
  }
  return base;
}

function levelForLocation(rng, location) {
  const range = ACT_LEVELS[location.act] || ACT_LEVELS[1];
  const base = location.level || Math.round((range.min + range.max) / 2);
  return Math.max(range.min, Math.min(range.max, base + randomInt(rng, -4, 4)));
}

function bossForAct(rng, act) {
  const eligible = BOSSES.filter((boss) => boss.act === act && boss.seedWeight > 0);
  const source = eligible.length ? eligible : BOSSES;
  return weightedPick(rng, source, 'seedWeight');
}

/**
 * Создаёт одну запись о смерти. rng позволяет генерировать
 * воспроизводимый демонстрационный набор.
 */
export function createDeath(rng, timestamp, id) {
  const roll = rng();
  let death;

  if (roll < 0.58) {
    const location = weightedPick(
      rng,
      LOCATIONS.filter((loc) => loc.act <= 3 && loc.weight >= 3)
    );
    const boss = bossForAct(rng, location.act);
    const causes = BOSS_DEATH_CAUSES[boss.name] || ['Сокрушительный удар'];
    const cls = pick(rng, CLASSES);
    death = {
      character: makeCharacterName(rng),
      class: cls.id,
      level: Math.max(2, Math.min(95, boss.level + randomInt(rng, -5, 3))),
      act: boss.act,
      location: boss.location,
      causeType: 'boss',
      cause: pick(rng, causes),
      killer: boss.name,
      note: rng() < 0.12 ? pick(rng, DEATH_NOTES) : ''
    };
  } else if (roll < 0.73) {
    const location = weightedPick(rng, LOCATIONS);
    const cls = pick(rng, CLASSES);
    death = {
      character: makeCharacterName(rng),
      class: cls.id,
      level: levelForLocation(rng, location),
      act: location.act,
      location: location.name,
      causeType: 'rare',
      cause: pick(rng, RARE_CAUSES),
      killer: pick(rng, RARE_KILLERS),
      note: rng() < 0.1 ? pick(rng, DEATH_NOTES) : ''
    };
  } else if (roll < 0.87) {
    const location = weightedPick(rng, LOCATIONS);
    const cls = pick(rng, CLASSES);
    death = {
      character: makeCharacterName(rng),
      class: cls.id,
      level: levelForLocation(rng, location),
      act: location.act,
      location: location.name,
      causeType: 'monster',
      cause: pick(rng, [
        'Окружение толпой',
        'Залп лучников',
        'Удар берсерка',
        'Ядовитый укус',
        'Скелеты-копейщики',
        'Стая зверей',
        'Огненный снаряд'
      ]),
      killer: pick(rng, [
        'Стая зверей',
        'Скелеты-копейщики',
        'Культисты',
        'Лучники Ваал',
        'Пепельные псы',
        'Болотные твари'
      ]),
      note: ''
    };
  } else if (roll < 0.94) {
    const location = weightedPick(rng, LOCATIONS);
    const cls = pick(rng, CLASSES);
    death = {
      character: makeCharacterName(rng),
      class: cls.id,
      level: levelForLocation(rng, location),
      act: location.act,
      location: location.name,
      causeType: 'environment',
      cause: pick(rng, ENVIRONMENT_CAUSES),
      killer: 'Окружение',
      note: rng() < 0.08 ? pick(rng, DEATH_NOTES) : ''
    };
  } else {
    const location = weightedPick(rng, LOCATIONS);
    const cls = pick(rng, CLASSES);
    death = {
      character: makeCharacterName(rng),
      class: cls.id,
      level: levelForLocation(rng, location),
      act: location.act,
      location: location.name,
      causeType: 'mechanic',
      cause: pick(rng, MECHANIC_CAUSES),
      killer: 'Механика',
      note: ''
    };
  }

  return {
    id,
    ...death,
    userId: null,
    createdAt: new Date(timestamp).toISOString()
  };
}

export function generateSeedDeaths(count = 640, now = Date.now()) {
  const rng = mulberry32(0x2f6e2b1);
  const deaths = [];
  const day = 86400000;

  for (let i = 0; i < count; i += 1) {
    let age;
    if (rng() < 0.2) {
      age = rng() * day * 0.98;
    } else {
      age = day + rng() * day * 27;
    }
    const timestamp = now - age;
    const id = `seed_${i.toString(36)}_${Math.floor(rng() * 1e6).toString(36)}`;
    deaths.push(createDeath(rng, timestamp, id));
  }

  return deaths.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function generateLiveDeath(now = Date.now()) {
  const id = `live_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return createDeath(Math.random, now - Math.random() * 120000, id);
}

export function createEmptyDatabase() {
  const now = Date.now();
  return {
    version: 1,
    seedVersion: SEED_VERSION,
    seededAt: new Date(now).toISOString(),
    users: [],
    sessions: {},
    deaths: [],
    meta: {
      totalSeedDeaths: 0,
      classes: CLASSES.length,
      acts: ACTS.length,
      causeTypes: Object.keys(CAUSE_TYPES).length
    }
  };
}

export function createSeedDatabase() {
  const now = Date.now();
  return {
    version: 1,
    seedVersion: SEED_VERSION,
    seededAt: new Date(now).toISOString(),
    users: [],
    sessions: {},
    deaths: generateSeedDeaths(640, now),
    meta: {
      totalSeedDeaths: 640,
      classes: CLASSES.length,
      acts: ACTS.length,
      causeTypes: Object.keys(CAUSE_TYPES).length
    }
  };
}
