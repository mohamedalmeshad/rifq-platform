import axios from 'axios';
import { AUTH_EXPIRED_EVENT, getStoredSession } from '../api/axiosClient';

const FRESH_TTL_MS = 12_000; // 12s: instant hit without redundant background fetch
const MAX_STALE_MS = 5 * 60 * 1000; // 5m: instant 0ms SWR hit + silent background revalidation
const MAX_CACHE_ENTRIES = 160;
const ABORT_GRACE_MS = 25; // Allows React StrictMode immediate remounts to share in-flight GETs
const INSTALLED_SYMBOL = Symbol.for('rifq.axios.swr.cache.installed');

/**
 * Domain invalidation map:
 * Whenever a POST/PATCH/PUT/DELETE succeeds against a matching resource path,
 * all cached GET entries whose canonical key contains any listed pattern are evicted.
 */
const MUTATION_INVALIDATION_RULES = [
  { match: '/revision-plans', invalidate: ['/revision-plans', '/weakness-analytics'] },
  { match: '/assignments', invalidate: ['/assignments', '/submissions'] },
  { match: '/submissions', invalidate: ['/assignments', '/submissions'] },
  { match: '/notifications', invalidate: ['/notifications'] },
  { match: '/quran-progress', invalidate: ['/quran-progress', '/weakness-analytics', '/revision-plans'] },
  { match: '/attendance', invalidate: ['/attendance', '/sessions', '/evaluations'] },
  { match: '/sessions', invalidate: ['/sessions', '/attendance', '/evaluations'] },
  { match: '/evaluations', invalidate: ['/evaluations'] },
  { match: '/online-classes', invalidate: ['/online-classes', '/sessions'] },
  { match: '/groups', invalidate: ['/groups', '/students', '/teachers', '/sessions'] },
  { match: '/students', invalidate: ['/students', '/parents', '/groups'] },
  { match: '/parents', invalidate: ['/parents', '/students'] },
  { match: '/teachers', invalidate: ['/teachers', '/groups'] },
  { match: '/branches', invalidate: ['/branches', '/audits'] },
  { match: '/users', invalidate: ['/users', '/teachers', '/students', '/parents', '/audits'] },
];

const cacheStore = new Map();
const inFlightGets = new Map();
const inFlightRevalidations = new Set();
const subscribers = new Set();

let activeUserScope = null;
let authListenerBound = false;

const cloneData = (value) => {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  try {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }
  } catch {
    // Fall back to JSON cloning below
  }
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
};

const parseRawPayload = (rawData) => {
  if (typeof rawData !== 'string') return cloneData(rawData);
  const trimmed = rawData.trim();
  if (!trimmed) return rawData;
  try {
    return JSON.parse(trimmed);
  } catch {
    return rawData;
  }
};

const safeSerialize = (value) => {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
};

const resolveUserScope = (config) => {
  const session = getStoredSession();
  const user = session?.user;
  if (user) {
    const id = user._id || user.id || user.email || 'user';
    return `${user.role || 'USER'}:${id}`;
  }

  const rawAuth =
    config?.headers?.Authorization ||
    config?.headers?.authorization ||
    (typeof config?.headers?.get === 'function' ? config.headers.get('Authorization') : '');

  if (typeof rawAuth === 'string' && rawAuth.length > 16) {
    return `token:${rawAuth.slice(-16)}`;
  }

  return 'anon';
};

const normalizePathAndParams = (rawUrl = '', rawParams = null, baseURL = '') => {
  let cleanUrl = String(rawUrl || '').trim();

  if (baseURL && cleanUrl.startsWith(baseURL)) {
    cleanUrl = cleanUrl.slice(baseURL.length);
  }

  try {
    if (/^https?:\/\//i.test(cleanUrl)) {
      const parsed = new URL(cleanUrl);
      cleanUrl = `${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Keep relative string as-is
  }

  const [pathPart, inlineQuery = ''] = cleanUrl.split('?');
  const normalizedPath = `/${pathPart.replace(/^\/+/, '').replace(/\/+$/, '')}`;

  const mergedParams = {};
  if (inlineQuery) {
    const sp = new URLSearchParams(inlineQuery);
    sp.forEach((val, key) => {
      mergedParams[key] = val;
    });
  }

  if (rawParams && typeof rawParams === 'object') {
    if (rawParams instanceof URLSearchParams) {
      rawParams.forEach((val, key) => {
        mergedParams[key] = val;
      });
    } else {
      Object.entries(rawParams).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          mergedParams[key] = String(val);
        }
      });
    }
  }

  const sortedEntries = Object.keys(mergedParams)
    .sort()
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(mergedParams[key])}`);

  const canonicalPath =
    sortedEntries.length > 0 ? `${normalizedPath}?${sortedEntries.join('&')}` : normalizedPath;

  return { normalizedPath, canonicalPath };
};

const buildCacheKey = (userScope, canonicalPath) => `${userScope}::${canonicalPath}`;

const isUncacheablePath = (normalizedPath) => normalizedPath.startsWith('/auth/');

const notifySubscribers = (event) => {
  subscribers.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // Isolate listener errors
    }
  });
};

const evictOldestIfNeeded = () => {
  while (cacheStore.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey === undefined) break;
    cacheStore.delete(oldestKey);
  }
};

const writeCacheEntry = (key, normalizedPath, response) => {
  const serialized = safeSerialize(response.data);
  const existing = cacheStore.get(key);
  const changed = !existing || existing.serialized !== serialized;

  cacheStore.delete(key);
  cacheStore.set(key, {
    key,
    normalizedPath,
    response: {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      data: cloneData(response.data),
    },
    serialized,
    updatedAt: Date.now(),
    stale: false,
  });
  evictOldestIfNeeded();

  return changed;
};

const toAxiosResponse = (cachedResponse, config) => ({
  ...cachedResponse,
  data: cloneData(cachedResponse.data),
  config,
});

const ensureUserScopeConsistency = (userScope) => {
  if (activeUserScope !== null && activeUserScope !== userScope) {
    clearQueryCache();
  }
  activeUserScope = userScope;
};

export const clearQueryCache = () => {
  cacheStore.clear();
  inFlightGets.forEach((entry) => {
    if (entry.abortTimer) window.clearTimeout(entry.abortTimer);
    entry.controller.abort();
  });
  inFlightGets.clear();
  inFlightRevalidations.clear();
  notifySubscribers({ type: 'clear' });
};

export const invalidateQueryCache = (patterns = []) => {
  const list = Array.isArray(patterns) ? patterns.filter(Boolean) : [patterns].filter(Boolean);
  if (list.length === 0) return;

  const invalidatedPaths = [];
  for (const [key, entry] of cacheStore.entries()) {
    if (list.some((pattern) => entry.normalizedPath.includes(pattern))) {
      cacheStore.delete(key);
      invalidatedPaths.push(entry.normalizedPath);
    }
  }

  if (invalidatedPaths.length > 0) {
    notifySubscribers({ type: 'invalidate', patterns: list, paths: invalidatedPaths });
  }
};

const invalidateForMutationPath = (normalizedPath) => {
  if (normalizedPath.startsWith('/auth/logout') || normalizedPath.startsWith('/auth/login')) {
    clearQueryCache();
    return;
  }

  const patterns = new Set();
  for (const rule of MUTATION_INVALIDATION_RULES) {
    if (normalizedPath.includes(rule.match)) {
      rule.invalidate.forEach((p) => patterns.add(p));
    }
  }

  const firstSegment = normalizedPath.split('/').filter(Boolean)[0];
  if (firstSegment) {
    patterns.add(`/${firstSegment}`);
  }

  invalidateQueryCache([...patterns]);
};

export const getCachedQueryData = (url, params = null) => {
  const userScope = resolveUserScope();
  ensureUserScopeConsistency(userScope);
  const { canonicalPath } = normalizePathAndParams(url, params);
  const key = buildCacheKey(userScope, canonicalPath);
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > MAX_STALE_MS) {
    cacheStore.delete(key);
    return null;
  }
  return parseRawPayload(entry.response.data);
};

export const subscribeQueryCache = (listener) => {
  if (typeof listener !== 'function') return () => {};
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
};

const runBackgroundRevalidation = ({ baseAdapter, key, normalizedPath, config, userScope }) => {
  if (inFlightRevalidations.has(key)) return;
  inFlightRevalidations.add(key);

  const bgConfig = {
    ...config,
    signal: undefined,
    cancelToken: undefined,
  };

  baseAdapter(bgConfig)
    .then((freshResponse) => {
      // Guard against user switch or logout while revalidation was in flight
      if (activeUserScope !== userScope) return;
      if (freshResponse?.status >= 200 && freshResponse?.status < 300) {
        const changed = writeCacheEntry(key, normalizedPath, freshResponse);
        if (changed) {
          notifySubscribers({
            type: 'revalidate',
            key,
            path: normalizedPath,
            data: parseRawPayload(freshResponse.data),
          });
        }
      }
    })
    .catch(() => {
      // Background revalidation errors are silent so UI stays uninterrupted
    })
    .finally(() => {
      inFlightRevalidations.delete(key);
    });
};

const runDeduplicatedNetworkGet = ({ baseAdapter, key, normalizedPath, config, userScope }) => {
  const createCanceledError = () => new axios.CanceledError('canceled', config);

  if (config.signal?.aborted) {
    return Promise.reject(createCanceledError());
  }

  let flight = inFlightGets.get(key);

  if (!flight) {
    const controller = new AbortController();
    flight = {
      controller,
      waiters: new Set(),
      abortTimer: null,
      settled: false,
    };
    inFlightGets.set(key, flight);

    const networkConfig = {
      ...config,
      signal: controller.signal,
      cancelToken: undefined,
    };

    baseAdapter(networkConfig)
      .then((response) => {
        flight.settled = true;
        inFlightGets.delete(key);

        if (activeUserScope === userScope && response?.status >= 200 && response?.status < 300) {
          writeCacheEntry(key, normalizedPath, response);
        }

        flight.waiters.forEach((waiter) => {
          waiter.cleanup();
          waiter.resolve(toAxiosResponse(response, waiter.config));
        });
        flight.waiters.clear();
      })
      .catch((error) => {
        flight.settled = true;
        inFlightGets.delete(key);

        flight.waiters.forEach((waiter) => {
          waiter.cleanup();
          waiter.reject(error);
        });
        flight.waiters.clear();
      });
  } else if (flight.abortTimer) {
    window.clearTimeout(flight.abortTimer);
    flight.abortTimer = null;
  }

  return new Promise((resolve, reject) => {
    const onCallerAbort = () => {
      waiter.cleanup();
      flight.waiters.delete(waiter);
      reject(createCanceledError());

      if (!flight.settled && flight.waiters.size === 0 && !flight.abortTimer) {
        flight.abortTimer = window.setTimeout(() => {
          flight.abortTimer = null;
          if (!flight.settled && flight.waiters.size === 0) {
            inFlightGets.delete(key);
            flight.controller.abort();
          }
        }, ABORT_GRACE_MS);
      }
    };

    const waiter = {
      config,
      resolve,
      reject,
      cleanup: () => {
        if (config.signal) {
          config.signal.removeEventListener('abort', onCallerAbort);
        }
      },
    };

    if (config.signal) {
      config.signal.addEventListener('abort', onCallerAbort, { once: true });
    }

    flight.waiters.add(waiter);
  });
};

export const installAxiosQueryCache = (client) => {
  if (!client || client[INSTALLED_SYMBOL]) return;

  const baseAdapter = axios.getAdapter(client.defaults.adapter);

  if (!authListenerBound && typeof window !== 'undefined') {
    authListenerBound = true;
    window.addEventListener(AUTH_EXPIRED_EVENT, clearQueryCache);
  }

  client.defaults.adapter = async (config) => {
    const method = String(config.method || 'get').toUpperCase();
    const userScope = resolveUserScope(config);
    ensureUserScopeConsistency(userScope);

    const { normalizedPath, canonicalPath } = normalizePathAndParams(
      config.url,
      config.params,
      config.baseURL
    );

    // Handle mutating requests (POST / PATCH / PUT / DELETE)
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      const response = await baseAdapter(config);
      if (response?.status >= 200 && response?.status < 300) {
        invalidateForMutationPath(normalizedPath);
      }
      return response;
    }

    // Bypass cache for auth endpoints, non-GET, or explicit opt-out
    if (method !== 'GET' || config.skipCache || isUncacheablePath(normalizedPath)) {
      return baseAdapter(config);
    }

    if (config.signal?.aborted) {
      throw new axios.CanceledError('canceled', config);
    }

    const key = buildCacheKey(userScope, canonicalPath);
    const cached = cacheStore.get(key);

    if (cached) {
      const age = Date.now() - cached.updatedAt;
      if (age < MAX_STALE_MS) {
        // Refresh LRU position
        cacheStore.delete(key);
        cacheStore.set(key, cached);

        // Stale-While-Revalidate: return cached data in 0ms and silently refresh if stale
        if (cached.stale || age >= FRESH_TTL_MS) {
          runBackgroundRevalidation({
            baseAdapter,
            key,
            normalizedPath,
            config,
            userScope,
          });
        }

        return toAxiosResponse(cached.response, config);
      }
      cacheStore.delete(key);
    }

    return runDeduplicatedNetworkGet({
      baseAdapter,
      key,
      normalizedPath,
      config,
      userScope,
    });
  };

  client[INSTALLED_SYMBOL] = true;
};
