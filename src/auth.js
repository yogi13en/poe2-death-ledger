import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;
const SESSION_TTL = 1000 * 60 * 60 * 24 * 7;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [algorithm, salt, hash] = stored.split('$');
  if (algorithm !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const derived = await scryptAsync(password, salt, expected.length);
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function newSession() {
  const token = crypto.randomBytes(32).toString('base64url');
  return {
    token,
    key: hashToken(token),
    expiresAt: Date.now() + SESSION_TTL
  };
}

export function uid(prefix = '') {
  return `${prefix}${crypto.randomUUID()}`;
}

export const SESSION_COOKIE = 'poe2_session';
export const SESSION_MAX_AGE = Math.floor(SESSION_TTL / 1000);
export { SESSION_TTL };
