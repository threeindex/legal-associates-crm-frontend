const SESSION_KEY = 'lacrm.auth.session';
const LANG_KEY = 'lacrm.lang';
const CHALLENGE_KEY = 'lacrm.auth.challenge';

const listeners = new Set();

export function subscribeSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifySession() {
  listeners.forEach((fn) => fn());
}

export function getSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(session) {
  if (session) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
  notifySession();
}

export function clearSession() {
  setSession(null);
}

/** Languages the API can answer in (X-Language header): English, Hindi, Gujarati. */
export const SUPPORTED_LANGUAGES = ['en', 'hi', 'gu'];

export function getLanguage() {
  try {
    const stored = window.localStorage.getItem(LANG_KEY);
    if (SUPPORTED_LANGUAGES.includes(stored)) return stored;
    const nav = typeof navigator !== 'undefined' ? (navigator.language || '').toLowerCase().split('-')[0] : '';
    return SUPPORTED_LANGUAGES.includes(nav) ? nav : 'en';
  } catch {
    return 'en';
  }
}

export function setLanguage(lang) {
  const next = SUPPORTED_LANGUAGES.includes(lang) ? lang : 'en';
  try {
    window.localStorage.setItem(LANG_KEY, next);
  } catch {
    // ignore storage errors
  }
  return next;
}

export function getChallenge() {
  try {
    const raw = window.sessionStorage.getItem(CHALLENGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setChallenge(data) {
  try {
    if (data) window.sessionStorage.setItem(CHALLENGE_KEY, JSON.stringify(data));
    else window.sessionStorage.removeItem(CHALLENGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function clearChallenge() {
  setChallenge(null);
}

const SIGNIN_KEY = 'lacrm.signin.remember';

/** Last organisation code and email typed at sign in. The password is never stored. */
export function getRememberedSignIn() {
  try {
    const raw = window.localStorage.getItem(SIGNIN_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return { orgCode: '', email: '' };
    return { orgCode: String(parsed.orgCode || ''), email: String(parsed.email || '') };
  } catch {
    return { orgCode: '', email: '' };
  }
}

export function rememberSignIn({ orgCode, email, keepOrgCode = false }) {
  try {
    const current = getRememberedSignIn();
    window.localStorage.setItem(
      SIGNIN_KEY,
      JSON.stringify({
        orgCode: keepOrgCode ? current.orgCode : orgCode || '',
        email: email || '',
      })
    );
  } catch {
    // ignore storage errors
  }
}
