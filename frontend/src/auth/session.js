const STORAGE_KEY = 'sherstyuga.session';
const LEGACY_KEYS = ['grooming_token', 'grooming_account_kind'];

/** Removes the keys written by the previous version of the frontend. */
export function dropLegacySession() {
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
}

/** { token, role, expiresAt } or null when missing, malformed or expired. */
export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!session?.token || !session.role) return null;
    if (msUntilExpiry(session) <= 0) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function writeSession(session) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

/** expiresAt comes from DateTime.UtcNow on the server. */
export function msUntilExpiry(session) {
  if (!session?.expiresAt) return Infinity;
  const text = String(session.expiresAt);
  const expiresAt = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`).getTime();
  return Number.isFinite(expiresAt) ? expiresAt - Date.now() : Infinity;
}
