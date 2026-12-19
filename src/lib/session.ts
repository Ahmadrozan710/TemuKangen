'use client';

/** Session disimpan di localStorage agar aman jika browser HP ter-refresh. */

export interface PlayerSession {
  playerId: string;
  token: string;
  name: string;
}

const pKey = (code: string) => `temukangen:player:${code.toUpperCase()}`;
const aKey = (code: string) => `temukangen:admin:${code.toUpperCase()}`;
const LAST_ADMIN = 'temukangen:lastAdminRoom';

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* mode private / storage penuh */
  }
}
function safeRemove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function getPlayerSession(code: string): PlayerSession | null {
  const raw = safeGet(pKey(code));
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as PlayerSession;
    return s && s.token ? s : null;
  } catch {
    return null;
  }
}
export function savePlayerSession(code: string, s: PlayerSession) {
  safeSet(pKey(code), JSON.stringify(s));
}
export function clearPlayerSession(code: string) {
  safeRemove(pKey(code));
}

export function getAdminToken(code: string): string | null {
  return safeGet(aKey(code));
}
export function saveAdminToken(code: string, token: string) {
  safeSet(aKey(code), token);
  safeSet(LAST_ADMIN, code.toUpperCase());
}
export function getLastAdminRoom(): string | null {
  const code = safeGet(LAST_ADMIN);
  return code && getAdminToken(code) ? code : null;
}
