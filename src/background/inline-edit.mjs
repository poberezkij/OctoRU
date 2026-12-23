import '../shared/scopes.js';
import { readDictionaries } from './dictionary.mjs';
import { GITHUB_TAB_PATTERNS, parseGitHubUrl } from './github.mjs';
import { readSettings, saveSettings } from './settings.mjs';
import { storageGet, storageRemove, storageSet } from './storage.mjs';
import { isSafeMapKey } from './validation.mjs';

export const menuId = 'octoru-edit-translation';
const sessionKey = (tabId) => 'ghru_edit_' + tabId;
const lifetime = 15 * 60 * 1000;

function validLine(value) {
  return typeof value === 'string' && value.length <= 500 && !!value.trim()
    && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value);
}

export function validEdit({ token, action, value, scope }) {
  return typeof token === 'string' && token.length === 36 &&
    (scope === undefined || scope === 'global' || scope === 'section') && (
    action === 'cancel' || action === 'reset' || (action === 'save' && validLine(value))
  );
}

function userValue(dictionary, key) {
  return Object.hasOwn(dictionary, key) ? dictionary[key] : null;
}

// A menu click grants one tab a single edit of one key. Session storage survives
// worker suspension while the user is typing, without retaining a page URL.
export async function openEditor(info, tab) {
  if (info.menuItemId !== menuId || (info.frameId ?? 0) !== 0 || !Number.isInteger(tab?.id)) return;
  const page = parseGitHubUrl(info.pageUrl);
  const current = parseGitHubUrl(tab.url);
  if (!page || !current || page.origin !== current.origin || page.pathname !== current.pathname) return;
  const scope = globalThis.OctoRUScopes.section(page);
  const send = (message) => chrome.tabs.sendMessage(tab.id, message, { frameId: 0 });
  const result = await send({ type: 'ghruEditTarget' });
  const key = result?.key;
  if (!validLine(key) || !isSafeMapKey(key.trim()) || key.trim() !== key) return;
  const { customTranslations } = await readDictionaries();
  const previous = userValue(customTranslations, key);
  const localKey = globalThis.OctoRUScopes.scopedKey(scope, key);
  const localValue = userValue(customTranslations, localKey);
  const token = crypto.randomUUID();
  const slot = sessionKey(tab.id);
  await storageSet('session', { [slot]: { key, token, previous, scope, localKey, localValue, expires: Date.now() + lifetime } });
  let opened = false;
  try {
    const response = await send({
      type: 'ghruOpenEditor', key, token, scope, general: previous, local: localValue
    });
    opened = response?.ok;
  } finally {
    if (!opened) await storageRemove('session', [slot]);
  }
}

export async function commitEdit({ token, action, value, scope }, sender) {
  const slot = sessionKey(sender.tab.id);
  const { [slot]: grant } = await storageGet('session', { [slot]: null });
  if (!grant || grant.token !== token) return { status: 'expired' };
  if (action === 'cancel' || grant.expires <= Date.now() || !(await readSettings()).enabled) {
    await storageRemove('session', [slot]);
    return { status: action === 'cancel' ? 'cancelled' : 'expired' };
  }
  const { customTranslations } = await readDictionaries();
  // During same-document navigation the content script's original URL can
  // differ from the current tab. The menu grant always belongs to the live route.
  const page = parseGitHubUrl(sender.tab.url || sender.url);
  if (!page || globalThis.OctoRUScopes.section(page) !== grant.scope) return { status: 'expired' };
  const key = scope === 'section' ? grant.localKey : grant.key;
  const expected = scope === 'section' ? grant.localValue : grant.previous;
  if (userValue(customTranslations, key) !== expected) return { status: 'conflict' };
  if (action === 'reset') delete customTranslations[key];
  else customTranslations[key] = value.trim();
  await saveSettings(undefined, customTranslations);
  await storageRemove('session', [slot]);
  return { status: 'saved' };
}

export function registerEditor(enqueue, ensureRuntime) {
  chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
      id: menuId,
      title: 'Изменить перевод в OctoRU',
      contexts: ['page', 'selection', 'link', 'image', 'editable'],
      documentUrlPatterns: GITHUB_TAB_PATTERNS
    });
  });
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    enqueue(async () => {
      await ensureRuntime();
      await openEditor(info, tab);
    }).catch(() => console.warn('OctoRU editor could not reach the tab'));
  });
  chrome.tabs.onRemoved.addListener((id) => {
    storageRemove('session', [sessionKey(id)]).catch(() => {});
  });
}
