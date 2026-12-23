import { DEFAULT_SETTINGS, SETTING_KEYS } from '../shared/settings.mjs';
import {
  LOCAL_UNTRANSLATED_KEY,
  LOCAL_USER_CUSTOM_DICT_KEY,
  SYNC_MIGRATED_KEY,
  SYNC_SETTINGS_KEY,
  UNTRANSLATED_LIST_MAX
} from './constants.mjs';
import { normalizeTranslationsDict, prepareDictionaryUpdate } from './dictionary.mjs';
import { broadcastToGitHubTabs, setBadge } from './github.mjs';
import { HISTORY_KEY, historyAfter } from './history.mjs';
import { storageGet, storageRemove, storageSet } from './storage.mjs';
import { isRecord } from './validation.mjs';

export function isSettingsPatch(value) {
  return isRecord(value) && Object.entries(value).every(([key, setting]) => (
    Object.hasOwn(DEFAULT_SETTINGS, key) && typeof setting === 'boolean'
  ));
}

function pickSettings(input) {
  return Object.fromEntries(SETTING_KEYS.flatMap((key) => (
    typeof input?.[key] === 'boolean' ? [[key, input[key]]] : []
  )));
}

export async function readSettings() {
  const sync = await storageGet('sync', { [SYNC_SETTINGS_KEY]: null });
  return { ...DEFAULT_SETTINGS, ...pickSettings(sync[SYNC_SETTINGS_KEY]) };
}

export async function migrateSettings() {
  const sync = await storageGet('sync', [
    SYNC_SETTINGS_KEY, SYNC_MIGRATED_KEY, ...SETTING_KEYS, 'customTranslations'
  ]);
  if (sync[SYNC_MIGRATED_KEY]) {
    if (!isRecord(sync[SYNC_SETTINGS_KEY])) {
      await storageSet('sync', { [SYNC_SETTINGS_KEY]: { ...DEFAULT_SETTINGS } });
    }
    return;
  }

  const local = await storageGet('local', {
    ghru_untranslated: [],
    [LOCAL_UNTRANSLATED_KEY]: [],
    [LOCAL_USER_CUSTOM_DICT_KEY]: null
  });
  const updates = {};
  const removes = [];
  if (isRecord(sync.customTranslations)) {
    updates[LOCAL_USER_CUSTOM_DICT_KEY] = {
      ...normalizeTranslationsDict(sync.customTranslations),
      ...normalizeTranslationsDict(local[LOCAL_USER_CUSTOM_DICT_KEY])
    };
  }
  if (Array.isArray(local.ghru_untranslated) && local.ghru_untranslated.length) {
    const existing = Array.isArray(local[LOCAL_UNTRANSLATED_KEY]) ? local[LOCAL_UNTRANSLATED_KEY] : [];
    const combined = [...new Set([...existing, ...local.ghru_untranslated])];
    updates[LOCAL_UNTRANSLATED_KEY] = combined.filter((value) => typeof value === 'string').slice(0, UNTRANSLATED_LIST_MAX);
    removes.push('ghru_untranslated');
  }
  if (Object.keys(updates).length) await storageSet('local', updates);
  if (removes.length) await storageRemove('local', removes);
  if (isRecord(sync.customTranslations)) await storageRemove('sync', ['customTranslations']);

  await storageSet('sync', {
    [SYNC_SETTINGS_KEY]: { ...DEFAULT_SETTINGS, ...pickSettings(sync), ...pickSettings(sync[SYNC_SETTINGS_KEY]) },
    [SYNC_MIGRATED_KEY]: true
  });
}

export async function saveSettings(patch, customTranslations, discardHistory = false) {
  const existing = await readSettings();
  const next = { ...existing, ...patch };
  const dictionary = customTranslations === undefined ? null : await prepareDictionaryUpdate(customTranslations);
  if (dictionary) {
    dictionary[HISTORY_KEY] = discardHistory ? [] : await historyAfter(dictionary[LOCAL_USER_CUSTOM_DICT_KEY]);
  }
  const settingsChanged = SETTING_KEYS.some((key) => existing[key] !== next[key]);
  if (settingsChanged) await storageSet('sync', { [SYNC_SETTINGS_KEY]: next });
  try {
    if (dictionary) await storageSet('local', dictionary);
  } catch (error) {
    if (settingsChanged) await storageSet('sync', { [SYNC_SETTINGS_KEY]: existing });
    throw error;
  }

  if (existing.enabled !== next.enabled) await setBadge(next.enabled);
  if (dictionary || SETTING_KEYS.some((key) => key !== 'adminMode' && existing[key] !== next[key])) {
    broadcastToGitHubTabs({ type: 'ghruReload' });
  }
  return next;
}
