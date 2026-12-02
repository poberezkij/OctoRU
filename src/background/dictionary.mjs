import {
  BUNDLED_DICT_FILE,
  BUNDLED_DICT_META_FILE,
  LOCAL_BUNDLED_DICT_SNAPSHOT_KEY,
  LOCAL_BUNDLED_DICT_VERSION_KEY,
  LOCAL_CUSTOM_DICT_KEY,
  LOCAL_USER_CUSTOM_DICT_KEY
} from './constants.mjs';
import { storageGet, storageSet } from './storage.mjs';
import { isRecord, isSafeMapKey } from './validation.mjs';

const DEFAULTS = {
  [LOCAL_CUSTOM_DICT_KEY]: {},
  [LOCAL_USER_CUSTOM_DICT_KEY]: null,
  [LOCAL_BUNDLED_DICT_VERSION_KEY]: '',
  [LOCAL_BUNDLED_DICT_SNAPSHOT_KEY]: {}
};
const MAX_IMPORT_CHARS = 2_000_000;
let bundledAssetsPromise;

export function normalizeTranslationsDict(dict) {
  if (!isRecord(dict)) return {};
  const result = {};
  for (const [key, value] of Object.entries(dict)) {
    const cleanKey = key.trim();
    const cleanValue = typeof value === 'string' ? value.trim() : '';
    if (cleanKey && cleanValue && isSafeMapKey(cleanKey)) result[cleanKey] = cleanValue;
  }
  return result;
}

export function isValidDictionaryImport(value) {
  if (!isRecord(value)) return false;
  let total = 0;
  for (const [key, translation] of Object.entries(value)) {
    if (!isSafeMapKey(key.trim()) || typeof translation !== 'string') return false;
    total += key.length + translation.length + 1;
    if (total > MAX_IMPORT_CHARS) return false;
  }
  return true;
}

export function recoverUserTranslations(existing, storedUser, snapshot, bundled) {
  if (isRecord(storedUser)) {
    const overrides = normalizeTranslationsDict(storedUser);
    // Older migrations wrote an empty placeholder without a bundled snapshot.
    if (Object.keys(overrides).length || Object.keys(snapshot).length || !Object.keys(existing).length) {
      return overrides;
    }
  }
  if (Object.keys(snapshot).length) {
    return Object.fromEntries(Object.entries(existing).filter(([key, value]) => (
      !Object.hasOwn(snapshot, key) || snapshot[key] !== value
    )));
  }
  if (Object.keys(existing).length > 100) {
    return Object.fromEntries(Object.entries(existing).filter(([key]) => !Object.hasOwn(bundled, key)));
  }
  return existing;
}

function dictsEqual(a, b) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key]);
}

async function readAsset(file) {
  const response = await fetch(chrome.runtime.getURL(file));
  if (!response.ok) throw new Error(`bundled_asset_fetch_failed_${response.status}`);
  return response.json();
}

function readBundledAssets() {
  if (!bundledAssetsPromise) {
    bundledAssetsPromise = Promise.all([readAsset(BUNDLED_DICT_FILE), readAsset(BUNDLED_DICT_META_FILE)])
      .then(([input, meta]) => {
        const bundled = normalizeTranslationsDict(input);
        const version = typeof meta?.version === 'string' && meta.version.trim();
        if (!version || !Object.keys(bundled).length) throw new Error('invalid_bundled_dictionary');
        return { bundled, version };
      })
      .catch((error) => {
        bundledAssetsPromise = undefined;
        throw error;
      });
  }
  return bundledAssetsPromise;
}

function buildDictionaryUpdate(user, bundled, version) {
  return {
    [LOCAL_CUSTOM_DICT_KEY]: { ...bundled, ...user },
    [LOCAL_USER_CUSTOM_DICT_KEY]: user,
    [LOCAL_BUNDLED_DICT_SNAPSHOT_KEY]: bundled,
    [LOCAL_BUNDLED_DICT_VERSION_KEY]: version
  };
}

export async function ensureBundledCustomDict() {
  const { bundled, version } = await readBundledAssets();
  const local = await storageGet('local', DEFAULTS);
  const existing = normalizeTranslationsDict(local[LOCAL_CUSTOM_DICT_KEY]);
  const storedUser = local[LOCAL_USER_CUSTOM_DICT_KEY];
  const snapshot = normalizeTranslationsDict(local[LOCAL_BUNDLED_DICT_SNAPSHOT_KEY]);
  const user = recoverUserTranslations(existing, storedUser, snapshot, bundled);
  const update = buildDictionaryUpdate(user, bundled, version);
  const dictChanged = !dictsEqual(existing, update[LOCAL_CUSTOM_DICT_KEY]);
  const userChanged = !isRecord(storedUser) || !dictsEqual(user, normalizeTranslationsDict(storedUser));
  if (dictChanged || userChanged || local[LOCAL_BUNDLED_DICT_VERSION_KEY] !== version || !dictsEqual(snapshot, bundled)) {
    await storageSet('local', update);
  }
  return dictChanged || userChanged;
}

export async function prepareDictionaryUpdate(input) {
  if (!isValidDictionaryImport(input)) throw new Error('invalid_custom_translations');
  const { bundled, version } = await readBundledAssets();
  return buildDictionaryUpdate(normalizeTranslationsDict(input), bundled, version);
}

export async function readDictionaries({ includeUserTranslations = true } = {}) {
  const defaults = { [LOCAL_CUSTOM_DICT_KEY]: {} };
  if (includeUserTranslations) defaults[LOCAL_USER_CUSTOM_DICT_KEY] = {};
  const local = await storageGet('local', defaults);
  const values = { effectiveTranslations: normalizeTranslationsDict(local[LOCAL_CUSTOM_DICT_KEY]) };
  if (includeUserTranslations) values.customTranslations = normalizeTranslationsDict(local[LOCAL_USER_CUSTOM_DICT_KEY]);
  return values;
}

export async function getDictionarySummary() {
  const local = await storageGet('local', DEFAULTS);
  return {
    version: local[LOCAL_BUNDLED_DICT_VERSION_KEY],
    bundledCount: Object.keys(normalizeTranslationsDict(local[LOCAL_BUNDLED_DICT_SNAPSHOT_KEY])).length,
    customCount: Object.keys(normalizeTranslationsDict(local[LOCAL_USER_CUSTOM_DICT_KEY])).length,
    effectiveCount: Object.keys(normalizeTranslationsDict(local[LOCAL_CUSTOM_DICT_KEY])).length
  };
}
