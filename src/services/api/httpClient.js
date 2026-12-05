import { RepositoryError } from './errors';
import { cachedRequest, clearRequestCache } from './requestCache';
import { clearSession, getLanguage, getSession, setSession, subscribeSession } from './session';

const RAW_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4007/api/v1';
export const API_BASE_URL = RAW_BASE.replace(/\/$/, '');

let unauthorizedHandler = null;
let refreshPromise = null;

// A different sign in (or a refreshed token) must never see another session's cached data.
subscribeSession(clearRequestCache);

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

function buildUrl(path, params) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalized}`, window.location.origin);
  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });
  }
  return url.toString();
}

function mapCode(code, status) {
  if (code === 'VALIDATION_ERROR') return 'VALIDATION';
  if (code) return code;
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 422) return 'VALIDATION';
  return 'INTERNAL';
}

async function parseBody(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function runRefresh() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const current = getSession();
    if (!current?.refreshToken || !current?.portal) {
      throw new RepositoryError('Your session has expired. Sign in again.', { code: 'UNAUTHORIZED', status: 401 });
    }
    const payload = {
      portal: current.portal,
      ...(current.portal === 'org' && current.orgCode ? { orgCode: current.orgCode } : {}),
      refreshToken: current.refreshToken,
    };
    const res = await fetch(buildUrl('/auth/refresh'), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Language': getLanguage(),
      },
      body: JSON.stringify(payload),
    });
    const json = await parseBody(res);
    if (!res.ok || json?.success === false || !json?.data?.accessToken) {
      throw new RepositoryError(json?.message || 'Your session has expired. Sign in again.', {
        code: mapCode(json?.code, res.status),
        fields: json?.fields || {},
        details: json?.details ?? null,
        status: res.status || 401,
      });
    }
    const next = {
      ...current,
      accessToken: json.data.accessToken,
      refreshToken: json.data.refreshToken || current.refreshToken,
    };
    setSession(next);
    return next;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

function isAuthBypassPath(path) {
  const clean = path.split('?')[0];
  return clean === '/auth/login' || clean === '/auth/refresh';
}

export async function request(path, options = {}) {
  const { method = 'GET', params, auth = true, rawEnvelope = false } = options;
  if (method !== 'GET') {
    // Writes change data: drop everything cached before and after so no screen reads stale rows.
    clearRequestCache();
    try {
      return await execute(path, options);
    } finally {
      clearRequestCache();
    }
  }
  const token = auth ? getSession()?.accessToken || '' : '';
  const key = `${token}|${getLanguage()}|${rawEnvelope ? 'raw' : 'data'}|${buildUrl(path, params)}`;
  return cachedRequest(key, () => execute(path, options));
}

async function execute(path, { method = 'GET', params, body, auth = true, skipRefresh = false, headers = {}, rawEnvelope = false } = {}) {
  const session = auth ? getSession() : null;
  const reqHeaders = {
    Accept: 'application/json',
    'X-Language': getLanguage(),
    ...headers,
  };
  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (auth && session?.accessToken) {
    reqHeaders.Authorization = `Bearer ${session.accessToken}`;
  }

  let res;
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new RepositoryError(err?.message || 'Unable to reach the server. Check your connection.', {
      code: 'NETWORK_ERROR',
      status: 0,
    });
  }

  if (res.status === 401 && auth && !skipRefresh && !isAuthBypassPath(path)) {
    try {
      await runRefresh();
      return execute(path, { method, params, body, auth, skipRefresh: true, headers, rawEnvelope });
    } catch (refreshError) {
      clearSession();
      unauthorizedHandler?.(refreshError);
      throw refreshError;
    }
  }

  const json = await parseBody(res);
  if (!res.ok || json?.success === false) {
    const code = mapCode(json?.code, res.status);
    throw new RepositoryError(json?.message || `Request failed (${res.status})`, {
      code,
      fields: json?.fields || {},
      details: json?.details ?? null,
      status: res.status,
    });
  }

  if (rawEnvelope) return json;
  if (json && Object.prototype.hasOwnProperty.call(json, 'data')) return json.data;
  return json;
}

export const get = (path, params, options) => request(path, { method: 'GET', params, ...options });
export const post = (path, body, options) => request(path, { method: 'POST', body, ...options });
export const patch = (path, body, options) => request(path, { method: 'PATCH', body, ...options });
export const put = (path, body, options) => request(path, { method: 'PUT', body, ...options });
export const del = (path, options) => request(path, { method: 'DELETE', ...options });

/**
 * Fetches all pages up to limit=500 per page and returns the combined array.
 * Handles both standard `{ data: [...], meta }` and `{ data: { rows: [...], meta } }` envelopes.
 */
export async function list(path, params = {}) {
  const combined = [];
  let page = 1;
  const maxPages = 50;

  while (page <= maxPages) {
    const envelope = await request(path, {
      method: 'GET',
      params: { ...params, page, limit: params.limit || 500 },
      rawEnvelope: true,
    });
    const payload = envelope?.data;
    let items;
    let meta;
    if (Array.isArray(payload)) {
      items = payload;
      meta = envelope?.meta;
    } else if (payload && Array.isArray(payload.rows)) {
      items = payload.rows;
      meta = payload.meta || envelope?.meta;
    } else {
      items = [];
      meta = null;
    }
    combined.push(...items);
    const totalPages = meta?.pages || 1;
    if (!meta || page >= totalPages || items.length === 0) break;
    page += 1;
  }

  return combined;
}
