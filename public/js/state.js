import { api } from './api.js';

export const app = {
  me: null,
  meta: null,
  bosses: null,
  bossesAt: 0,
  stats: null,
  statsAt: 0
};

export function setMe(user) {
  app.me = user || null;
  window.dispatchEvent(new CustomEvent('auth:change', { detail: app.me }));
}

export async function ensureMe() {
  try {
    const data = await api.me();
    app.me = data.user || null;
  } catch {
    app.me = null;
  }
  return app.me;
}

export async function ensureMeta() {
  if (app.meta) return app.meta;
  app.meta = await api.meta();
  return app.meta;
}

export async function loadBosses(force = false) {
  const fresh = Date.now() - app.bossesAt < 60000;
  if (app.bosses && fresh && !force) return app.bosses;
  const data = await api.bosses();
  app.bosses = data.bosses;
  app.bossesAt = Date.now();
  return app.bosses;
}

export function findBoss(slug) {
  return app.bosses?.find((boss) => boss.slug === slug) || null;
}

export function findBossByName(name) {
  return app.bosses?.find((boss) => boss.name === name) || null;
}

export function isAuthed() {
  return Boolean(app.me);
}

export function navigate(path) {
  const target = path.startsWith('#') ? path : `#${path}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = target;
  }
}

export function currentPath() {
  return window.location.hash.replace(/^#/, '') || '/';
}

export function loginHref(next = '') {
  return `#/login${next ? `?next=${encodeURIComponent(next)}` : ''}`;
}
