import { LOCAL_USER_CUSTOM_DICT_KEY } from './constants.mjs';
import { storageGet, storageRemove } from './storage.mjs';
import { isSafeMapKey } from './validation.mjs';

export const HISTORY_KEY = 'ghru_translation_history_v1';
const limit = 100;
const budget = 250_000;
const own = (map, key) => Object.hasOwn(map, key) ? map[key] : null;

async function state() {
  const local = await storageGet('local', { [HISTORY_KEY]: [], [LOCAL_USER_CUSTOM_DICT_KEY]: {} });
  return { entries: local[HISTORY_KEY] || [], dictionary: local[LOCAL_USER_CUSTOM_DICT_KEY] || {} };
}

// The caller commits history and dictionary in the same local storage write.
// Keep imported dictionaries from turning the log into an unbounded backup.
export async function historyAfter(next) {
  const { entries, dictionary } = await state();
  const added = [];
  let remaining = budget;
  const cost = (item) => item.key.length + (item.before?.length || 0) + (item.after?.length || 0);
  const at = Date.now();
  for (const key of new Set([...Object.keys(next), ...Object.keys(dictionary)])) {
    const before = own(dictionary, key);
    const after = own(next, key);
    if (before === after || !isSafeMapKey(key)) continue;
    const item = { id: crypto.randomUUID(), at, key, before, after };
    if (cost(item) > remaining) continue;
    remaining -= cost(item);
    added.push(item);
    if (added.length === limit) break;
  }
  if (!added.length) return entries;
  for (const item of entries) {
    if (added.length >= limit || cost(item) > remaining) break;
    remaining -= cost(item);
    added.push(item);
  }
  return added;
}

export async function getHistory() {
  const { entries, dictionary } = await state();
  return { entries: entries.map((entry) => ({
    ...entry, current: own(dictionary, entry.key)
  })) };
}

export async function restoreTranslation({ id, current }) {
  const { entries, dictionary } = await state();
  const entry = entries.find((item) => item.id === id);
  if (!entry || !isSafeMapKey(entry.key) || current !== own(dictionary, entry.key)) {
    throw new Error('Словарь изменился. Обновите историю и повторите попытку.');
  }
  if (entry.before === null) delete dictionary[entry.key];
  else dictionary[entry.key] = entry.before;
  return dictionary;
}

export async function clearHistory() {
  await storageRemove('local', [HISTORY_KEY]);
}
