const assert = require('node:assert/strict');
const { before, beforeEach, test } = require('node:test');

const extensionId = 'a'.repeat(32);
const ui = { id: extensionId, url: `chrome-extension://${extensionId}/options.html` };
const content = {
  id: extensionId, url: 'https://github.com/settings/profile', frameId: 0, tab: { id: 1 }
};

const bundleVersion = '2026-12-02-2-test';
const bundle = { 'Sign in': 'Войти', Profile: 'Профиль' };
let modules;
let constants;
let mock;

function mockChrome() {
  const records = { sync: {}, local: {}, session: {} };
  const runtime = {
    id: extensionId,
    getURL: (file) => `chrome-extension://${extensionId}/${file}`,
    onMessage: { addListener(handler) { runtime.listener = handler; } }
  };
  const failures = [];
  const storage = {};
  const writes = [];
  const reads = [];
  const tabs = new Map();
  const broadcasts = [];
  const listeners = { updated: new Set(), removed: new Set() };
  let nextTabId = 20;

  function event(set) {
    return { addListener: (fn) => set.add(fn), removeListener: (fn) => set.delete(fn) };
  }

  function complete(callback, body, error) {
    setImmediate(() => {
      if (error) runtime.lastError = { message: error };
      try { callback(error ? undefined : body()); }
      finally { delete runtime.lastError; }
    });
  }

  for (const [area, record] of Object.entries(records)) {
    const run = (method, callback, body) => {
      const failure = failures.findIndex((entry) => entry === `${area}.${method}`);
      const error = failure !== -1 && failures.splice(failure, 1)[0];
      complete(callback, body, error && `mock ${error} failed`);
    };
    storage[area] = {
      get(query, callback) {
        reads.push([area, query]);
        run('get', callback, () => {
          if (Array.isArray(query)) return structuredClone(Object.fromEntries(query.map((key) => [key, record[key]])));
          return structuredClone(Object.fromEntries(Object.entries(query).map(([key, fallback]) => [
            key, Object.hasOwn(record, key) ? record[key] : fallback
          ])));
        });
      },
      set(patch, callback) {
        run('set', callback, () => {
          const copy = structuredClone(patch);
          Object.assign(record, copy);
          writes.push([area, copy]);
        });
      },
      remove(keys, callback) {
        run('remove', callback, () => {
          for (const key of Array.isArray(keys) ? keys : [keys]) delete record[key];
        });
      }
    };
  }

  globalThis.chrome = {
    runtime, storage, action: {},
    tabs: {
      onUpdated: event(listeners.updated),
      onRemoved: event(listeners.removed),
      query(query, callback) { complete(callback, () => []); },
      sendMessage(id, message, callback) {
        complete(callback, () => {
          broadcasts.push({ id, message });
          return { ok: true };
        });
      },
      create(props, callback) {
        complete(callback, () => {
          const tab = { id: nextTabId++, status: 'complete', url: props.url };
          tabs.set(tab.id, tab);
          return tab;
        });
      },
      update(id, props, callback) {
        complete(callback, () => {
          const tab = tabs.get(id);
          Object.assign(tab, props);
          return tab;
        });
      },
      get(id, callback) {
        complete(callback, () => tabs.get(id), tabs.has(id) ? null : 'tab not found');
      },
      remove(id, callback) {
        complete(callback, () => {
          tabs.delete(id);
          for (const listener of listeners.removed) listener(id);
        });
      }
    }
  };
  let fetchCount = 0;
  globalThis.fetch = async (url) => {
    fetchCount += 1;
    const response = url.endsWith('dict-version.json') ? { version: bundleVersion } : bundle;
    return { ok: true, json: async () => structuredClone(response) };
  };
  return {
    records, runtime, failures, writes, reads, tabs, broadcasts, listeners,
    get fetchCount() { return fetchCount; }
  };
}

function send(type, fields = {}, sender = ui) {
  return new Promise((resolve) => mock.runtime.listener({ type, ...fields }, sender, resolve));
}

async function eventually(testCondition) {
  for (let step = 0; step < 100; step += 1) {
    if (await testCondition()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  assert.fail('Audit state did not settle');
}

before(async () => {
  const moduleNames = ['audit', 'constants', 'coverage', 'dictionary', 'messaging', 'reports', 'settings', 'storage'];
  const exports = await Promise.all(moduleNames.map((name) => import(`../src/background/${name}.mjs`)));
  modules = Object.fromEntries(moduleNames.map((name, i) => [name, exports[i]]));
  constants = modules.constants;
});

beforeEach(() => {
  mock = mockChrome();
  modules.messaging.registerMessages({
    ensureReady: modules.settings.migrateSettings,
    refreshDictionary: modules.dictionary.ensureBundledCustomDict,
    enqueue: modules.storage.createOperationQueue()
  });
});

test('message validation separates trusted UI, GitHub content, and other senders', async () => {
  const { authorizeMessage } = modules.messaging;
  assert.deepEqual(authorizeMessage({ type: 'ghruGetSettings' }, content, extensionId), { role: 'content' });
  assert.deepEqual(authorizeMessage({ type: 'ghruGetSettings' }, ui, extensionId), { role: 'ui' });
  assert.equal(authorizeMessage({ type: 'ghruGetSettings' }, { ...content, frameId: 2 }, extensionId).error, 'forbidden_message');
  assert.equal(authorizeMessage({ type: 'ghruGetSettings' }, { ...content, url: 'https://example.com/' }, extensionId).error, 'forbidden_message');
  assert.equal((await send('ghruSaveSettings', { settings: { enabled: false } }, content)).error, 'forbidden_message');
  assert.equal((await send('ghruReportCoverage', { translated: [] })).error, 'forbidden_message');
  assert.equal((await send('ghruToggleEnabled', { enabled: 'false' })).error, 'invalid_message');
  assert.equal((await send('ghruSaveSettings', { settings: { unknown: true } })).error, 'invalid_message');
  assert.equal((await send('ghruSaveSettings', { customTranslations: { test: [] } })).error, 'invalid_message');
  assert.equal((await send('unknown')).error, 'unknown_message');
  assert.equal(mock.writes.length, 0);
});

test('legacy migration keeps current V2 fields and only marks completion after local reads and writes', async () => {
  Object.assign(mock.records.sync, {
    enabled: false,
    customTranslations: { 'Old entry': 'Старый перевод' },
    [constants.SYNC_SETTINGS_KEY]: { enabled: true, glossaryMode: true }
  });
  Object.assign(mock.records.local, {
    ghru_untranslated: ['Legacy', 'Current'],
    [constants.LOCAL_UNTRANSLATED_KEY]: ['Current'],
    [constants.LOCAL_USER_CUSTOM_DICT_KEY]: { 'New entry': 'Новый перевод' }
  });
  mock.failures.push('local.set');
  await assert.rejects(modules.settings.migrateSettings(), /local.set failed/);
  assert.equal(mock.records.sync[constants.SYNC_MIGRATED_KEY], undefined);
  await modules.settings.migrateSettings();
  assert.equal(mock.records.sync[constants.SYNC_MIGRATED_KEY], true);
  assert.equal(mock.records.sync[constants.SYNC_SETTINGS_KEY].enabled, true);
  assert.equal(mock.records.sync[constants.SYNC_SETTINGS_KEY].glossaryMode, true);
  assert.deepEqual(mock.records.local[constants.LOCAL_UNTRANSLATED_KEY], ['Current', 'Legacy']);
  assert.deepEqual(mock.records.local[constants.LOCAL_USER_CUSTOM_DICT_KEY], {
    'Old entry': 'Старый перевод', 'New entry': 'Новый перевод'
  });
  assert.equal(mock.records.sync.customTranslations, undefined);
  const writes = mock.writes.length;
  await modules.settings.migrateSettings();
  assert.equal(mock.writes.length, writes);
});

test('bundled assets are loaded once and user overrides survive an update while explicit resets stay empty', async () => {
  const { ensureBundledCustomDict, recoverUserTranslations } = modules.dictionary;
  const previous = { 'Sign in': 'Старая строка', Profile: 'Старый профиль' };
  Object.assign(mock.records.local, {
    [constants.LOCAL_CUSTOM_DICT_KEY]: { ...previous, Profile: 'Мой профиль' },
    [constants.LOCAL_BUNDLED_DICT_SNAPSHOT_KEY]: previous
  });
  assert.equal(await ensureBundledCustomDict(), true);
  assert.equal(await ensureBundledCustomDict(), false);
  assert.equal(mock.fetchCount, 2);
  assert.deepEqual(mock.records.local[constants.LOCAL_CUSTOM_DICT_KEY], { ...bundle, Profile: 'Мой профиль' });
  assert.deepEqual(recoverUserTranslations({ ...previous, Profile: 'Мой профиль' }, {}, previous, bundle), {});
  assert.deepEqual(recoverUserTranslations({ Custom: 'Перевод' }, {}, {}, bundle), { Custom: 'Перевод' });
  const reset = await send('ghruSaveSettings', { customTranslations: {} });
  assert.equal(reset.ok, true);
  assert.equal(await ensureBundledCustomDict(), false);
  assert.deepEqual(mock.records.local[constants.LOCAL_USER_CUSTOM_DICT_KEY], {});
});

test('settings and dictionary integration preserves omitted settings and rolls back when local writing fails', async () => {
  await modules.settings.migrateSettings();
  assert.equal((await send('ghruSaveSettings', { settings: { glossaryMode: true } })).ok, true);
  mock.failures.push('local.set');
  const failed = await send('ghruSaveSettings', {
    settings: { enabled: false }, customTranslations: { Profile: 'Персональный профиль' }
  });
  assert.equal(failed.ok, false);
  assert.equal((await send('ghruGetDashboard')).settings.enabled, true);
  assert.equal((await send('ghruToggleEnabled', { enabled: false })).ok, true);
  assert.equal((await send('ghruSaveSettings', { customTranslations: { Profile: 'Персональный профиль' } })).ok, true);
  const uiState = await send('ghruGetDashboard');
  assert.equal(uiState.settings.enabled, false);
  assert.equal(uiState.settings.glossaryMode, true);
  assert.deepEqual(uiState.dictionary, { version: bundleVersion, bundledCount: 2, customCount: 1, effectiveCount: 2 });
  assert.equal((await send('ghruGetSettings', {}, content)).effectiveTranslations.Profile, 'Персональный профиль');
});

test('parallel reports merge exactly once and coverage history tracks distinct translated keys', async () => {
  const key = 'Unhandled label';
  const row = { key, count: 3, section: 'settings', source: 'text', url: content.url + '?private=value', selector: 'button' };
  const outcomes = await Promise.all([
    send('ghruReportUntranslated', { items: [key], rows: [row] }, content),
    send('ghruReportUntranslated', { items: [key], rows: [row] }, content),
    send('ghruReportCoverage', { untranslated: [{ key, section: 'settings' }] }, content),
    send('ghruReportCoverage', { translated: [{ key, section: 'settings' }] }, content)
  ]);
  assert.equal(outcomes.every(({ ok }) => ok), true);
  const { report } = await send('ghruGetUntranslatedReport', {
    filters: { section: 'settings', minCount: 6, url: content.url, source: 'text' }
  });
  assert.equal(report.entries[0].count, 6);
  assert.deepEqual(report.entries[0].urls, { [content.url]: 6 });
  assert.deepEqual(report.template, { [key]: '' });
  assert.equal((await send('ghruGetUntranslatedReport', { filters: { section: 'pr' } })).report.filteredCount, 0);
  const { coverage } = await send('ghruGetCoverage');
  assert.equal(coverage.sections.settings.translatedCount, 1);
  assert.equal(coverage.sections.settings.untranslatedCount, 0);
  assert.equal(coverage.history.length, 1);
  assert.equal(coverage.history[0].percent, 100);
  await send('ghruClearCoverage');
  assert.deepEqual((await send('ghruGetCoverage')).coverage.history, []);
});

test('debug storage retains counts and permanently removes old sampled page text', async () => {
  const key = constants.LOCAL_COLLECTOR_DEBUG_KEY;
  mock.records.local[key] = { reasons: { outside_ui_scope: 5 }, samples: { outside_ui_scope: ['old page text'] } };
  await modules.reports.removeLegacyDiagnosticSamples();
  assert.deepEqual(mock.records.local[key].samples, {});
  assert.equal((await send('ghruReportCollectorDebug', {
    payload: { reasons: { outside_ui_scope: 2 }, samples: { outside_ui_scope: ['new page text'] } }
  }, content)).ok, true);
  assert.deepEqual(mock.records.local[key].samples, {});
  assert.equal(mock.records.local[key].reasons.outside_ui_scope, 7);
});

test('audit settings are scoped to its own tab and completion removes listeners and session state', async () => {
  assert.equal((await send('ghruSaveSettings', { settings: { collectUntranslated: false, enabled: false } })).ok, true);
  const started = await send('ghruStartAutoAudit', { dwellMs: 1500, urls: [content.url] });
  assert.equal(started.ok, true);
  await eventually(() => mock.broadcasts.some(({ message }) => message.type === 'ghruForceScan'));
  const tabId = [...mock.tabs.keys()][0];
  const auditSettings = (await send('ghruGetSettings', {}, { ...content, tab: { id: tabId } })).settings;
  assert.equal(auditSettings.collectUntranslated, true);
  assert.equal(auditSettings.strictUiOnlyMode, true);
  assert.equal(auditSettings.enabled, true);
  assert.equal((await send('ghruGetSettings', {}, content)).settings.enabled, false);
  await send('ghruStopAutoAudit');
  await eventually(async () => !(await send('ghruGetAutoAuditState')).state.running);
  const history = (await send('ghruGetAutoAuditState')).state.history;
  assert.equal(history[0].status, 'stopped');
  assert.equal(history[0].completed, 1);
  assert.equal(mock.tabs.size + mock.listeners.updated.size + mock.listeners.removed.size, 0);
  assert.equal(mock.records.session[constants.SESSION_ACTIVE_AUDIT_KEY], undefined);
  assert.equal((await send('ghruGetDashboard')).settings.collectUntranslated, false);
});

test('a restarted worker records an interrupted audit and closes its stale session tab', async () => {
  const tabId = 20;
  mock.tabs.set(tabId, { id: tabId, status: 'complete', url: content.url });
  mock.records.session[constants.SESSION_ACTIVE_AUDIT_KEY] = {
    startedAt: '2026-12-02T17:00:00.000Z', tabId, completed: 2, total: 5
  };
  await modules.audit.recoverInterruptedAudit();
  const { history } = await modules.audit.getAutoAuditState();
  assert.equal(history[0].status, 'interrupted');
  assert.equal(history[0].completed, 2);
  assert.equal(mock.tabs.size, 0);
  assert.equal(mock.records.session[constants.SESSION_ACTIVE_AUDIT_KEY], undefined);
});

async function beginEdit(key, sender = content) {
  const { openEditor, menuId } = await import('../src/background/inline-edit.mjs');
  let dialog;
  const previous = chrome.tabs.sendMessage;
  try {
    chrome.tabs.sendMessage = async (id, message, { frameId }) => {
      assert.equal(id, sender.tab.id);
      assert.equal(frameId, 0);
      if (message.type === 'ghruEditTarget') return { key };
      assert.equal(message.type, 'ghruOpenEditor');
      dialog = message;
      return { ok: true };
    };
    await openEditor({ menuItemId: menuId, pageUrl: sender.url, frameId: sender.frameId },
      { id: sender.tab.id, url: sender.url });
  } finally {
    chrome.tabs.sendMessage = previous;
  }
  return dialog;
}

test('inline editor requires a menu gesture on the right tab and accepts only one bounded edit', async () => {
  await send('ghruSaveSettings', { customTranslations: { Profile: 'Профиль участника' } });
  assert.equal(await beginEdit('Sign in', { ...content, frameId: 2 }), undefined);
  assert.equal(await beginEdit('Sign in', { ...content, url: 'https://other.invalid' }), undefined);
  assert.equal(await beginEdit('__proto__'), undefined);
  assert.equal(await beginEdit('constructor'), undefined);
  const { token, general } = await beginEdit('Sign in');
  assert.equal(general, null);
  const command = { token, action: 'save', value: ' Войти в профиль ' };
  assert.equal((await send('ghruInlineEdit', command, ui)).error, 'forbidden_message');
  assert.equal((await send('ghruInlineEdit', command, { ...content, tab: { id: 2 } })).status, 'expired');
  assert.equal((await send('ghruInlineEdit', { ...command, token: 'x'.repeat(36) }, content)).status, 'expired');
  for (const value of ['', ' ', 'a'.repeat(501), 'line\nbreak', 1]) {
    assert.equal((await send('ghruInlineEdit', { ...command, value }, content)).error, 'invalid_message');
  }
  assert.equal((await send('ghruInlineEdit', { ...command, key: 'Profile' }, content)).status, 'saved');
  assert.equal((await send('ghruInlineEdit', command, content)).status, 'expired');
  assert.deepEqual((await send('ghruGetSettings')).customTranslations, {
    Profile: 'Профиль участника', 'Sign in': 'Войти в профиль'
  });
  assert.deepEqual(mock.records.session, {});
});

test('inline edits merge different keys, reject stale writes, and cancel without saving', async () => {
  await send('ghruSaveSettings', { customTranslations: {} });
  const other = { ...content, tab: { id: 3 } };
  const save = (edit, sender, value) => send('ghruInlineEdit', { action: 'save', token: edit.token, value }, sender);
  const a = await beginEdit('Profile');
  const b = await beginEdit('Sign in', other);
  const result = await Promise.all([save(a, content, 'Мой профиль'), save(b, other, 'Вход')]);
  assert.deepEqual(result.map((r) => r.status), ['saved', 'saved']);
  const c = await beginEdit('Profile');
  const d = await beginEdit('Profile', other);
  assert.equal(c.general, 'Мой профиль');
  assert.equal((await save(c, content, 'Учётная запись')).status, 'saved');
  assert.equal((await save(d, other, 'Устаревший текст')).status, 'conflict');
  assert.equal((await send('ghruSaveSettings', { previousTranslations: {}, customTranslations: {} })).ok, false);
  assert.equal((await send('ghruInlineEdit', { token: d.token, action: 'cancel' }, other)).status, 'cancelled');
  const e = await beginEdit('Profile');
  Object.values(mock.records.session)[0].expires = 0;
  assert.equal((await save(e, content, 'Просрочено')).status, 'expired');
  assert.deepEqual((await send('ghruGetSettings')).customTranslations, { Profile: 'Учётная запись', 'Sign in': 'Вход' });
});

test('scoped overrides follow the active route and cannot change unrelated sections', async () => {
  const cases = {
    'github.com/a/b/issues/10': 'issues', 'github.com/a/b/pull/42/files': 'pr',
    'github.com/a/b/actions/runs/99': 'actions', 'github.com/a/b/settings': 'settings',
    'github.com/settings/profile': 'settings', 'github.com/a/b': 'repo',
    'github.com/a/b/releases/tag/test': 'releases', 'github.com/orgs/a/projects/2': 'projects',
    'github.com/notifications': 'notifications', 'gist.github.com/a/abc': 'gist'
  };
  for (const [address, expected] of Object.entries(cases)) {
    assert.equal(globalThis.OctoRUScopes.section(new URL('https://' + address)), expected);
  }
  await send('ghruSaveSettings', { customTranslations: { Profile: 'Профиль' } });
  const a = await beginEdit('Profile');
  const action = { token: a.token, action: 'save', scope: 'section', value: 'Мои данные' };
  const moved = { ...content, tab: { id: 1, url: 'https://github.com/team/project/issues' } };
  assert.equal((await send('ghruInlineEdit', action, moved)).status, 'expired');
  const b = await beginEdit('Profile');
  action.token = b.token;
  assert.equal((await send('ghruInlineEdit', { ...action, scope: 'pr' }, content)).error, 'invalid_message');
  assert.equal((await send('ghruInlineEdit', action, content)).status, 'saved');
  assert.deepEqual((await send('ghruGetSettings')).customTranslations, {
    Profile: 'Профиль', '[settings] Profile': 'Мои данные'
  });
  const c = await beginEdit('Profile');
  assert.equal(c.local, 'Мои данные');
  assert.equal((await send('ghruInlineEdit', { action: 'reset', token: c.token, scope: 'section' }, content)).status, 'saved');
  assert.deepEqual((await send('ghruGetSettings')).customTranslations, { Profile: 'Профиль' });
});

test('history is local to the UI, atomic, bounded, and reversible without overwriting other entries', async () => {
  for (const command of ['ghruGetHistory', 'ghruRestoreTranslation', 'ghruClearHistory']) {
    assert.equal((await send(command, {}, content)).error, 'forbidden_message');
  }
  const save = (customTranslations) => send('ghruSaveSettings', { customTranslations });
  await save({ Profile: 'Первый' });
  await save({ Profile: 'Второй' });
  const { entries } = await send('ghruGetHistory');
  assert.equal(entries.length, 2);
  assert.equal(entries[0].before, 'Первый');
  assert.equal(entries[0].after, 'Второй');
  await save({ Profile: 'Второй' });
  assert.equal((await send('ghruGetHistory')).entries.length, 2);
  mock.failures.push('local.set');
  assert.equal((await save({ Profile: 'Ошибка' })).ok, false);
  assert.deepEqual((await send('ghruGetHistory')).entries, entries);
  const { id, current } = entries[0];
  await save({ Profile: 'Третий', Other: 'Другое' });
  assert.equal((await send('ghruRestoreTranslation', { id, current })).ok, false);
  assert.equal((await send('ghruRestoreTranslation', { id, current: 'Третий' })).ok, true);
  assert.deepEqual((await send('ghruGetSettings')).customTranslations, { Profile: 'Первый', Other: 'Другое' });
  const latest = (await send('ghruGetHistory')).entries[0];
  assert.equal(latest.before, 'Третий');
  assert.equal(latest.after, 'Первый');
  await save(Object.fromEntries(Array.from({ length: 120 }, (_, i) => ['Key ' + i, 'Запись ' + i])));
  assert.equal((await send('ghruGetHistory')).entries.length, 100);
  await send('ghruClearHistory');
  assert.deepEqual((await send('ghruGetHistory')).entries, []);
  assert.equal(Object.keys((await send('ghruGetSettings')).customTranslations).length, 120);
  await send('ghruSaveSettings', { customTranslations: {}, discardHistory: true });
  assert.deepEqual((await send('ghruGetHistory')).entries, []);
});
