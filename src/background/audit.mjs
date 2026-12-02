import { LOCAL_AUDIT_HISTORY_KEY, SESSION_ACTIVE_AUDIT_KEY } from './constants.mjs';
import { GITHUB_TAB_PATTERNS, parseGitHubUrl } from './github.mjs';
import { storageGet, storageRemove, storageSet } from './storage.mjs';

const MAX_AUDIT_URLS = 100;
const MAX_AUDIT_HISTORY = 30;
const GITHUB_NO_USER_CONTENT_URLS = [
  // Core / marketing
  'https://github.com/',
  'https://github.com/features',
  'https://github.com/features/actions',
  'https://github.com/features/codespaces',
  'https://github.com/features/code-review',
  'https://github.com/features/issues',
  'https://github.com/features/copilot',
  'https://github.com/features/copilot/plans',
  'https://github.com/solutions',
  'https://github.com/enterprise',
  'https://github.com/enterprise/contact',
  'https://github.com/enterprise/contact/data-residency',
  'https://github.com/organizations/enterprise_plan',
  'https://github.com/pricing',
  'https://github.com/pricing/calculator',

  // Security / trust / compliance
  'https://github.com/security',
  'https://github.com/security/advanced-security',
  'https://github.com/security/contact-sales',
  'https://github.com/trust-center/privacy',

  // Agreements / terms
  'https://github.com/customer-terms',
  'https://github.com/customer-terms/general-terms',

  // Meta / utilities
  'https://github.com/sitemap',
  'https://github.com/robots.txt',
  'https://github.com/advisories',

  // Auth
  'https://github.com/login',
  'https://github.com/join',
  'https://github.com/password_reset',

  // Settings
  'https://github.com/settings',
  'https://github.com/settings/profile',
  'https://github.com/settings/account',
  'https://github.com/settings/emails',
  'https://github.com/settings/notifications',
  'https://github.com/settings/appearance',
  'https://github.com/settings/accessibility',
  'https://github.com/settings/security',
  'https://github.com/settings/security-log',
  'https://github.com/settings/sessions',
  'https://github.com/settings/keys',
  'https://github.com/settings/tokens',
  'https://github.com/settings/applications',
  'https://github.com/settings/developers',
  'https://github.com/settings/apps',
  'https://github.com/settings/apps/new',
  'https://github.com/settings/installations',
  'https://github.com/settings/repositories',
  'https://github.com/settings/blocked_users',
  'https://github.com/settings/billing/plans',
  'https://github.com/settings/copilot',
  'https://github.com/settings/admin'
];

const AUTO_AUDIT_DEFAULT_URLS = Array.from(new Set([
  // Existing high-signal product flows
  'https://github.com/dashboard',
  'https://github.com/notifications',
  'https://github.com/pulls',
  'https://github.com/issues',
  'https://github.com/explore',
  'https://github.com/marketplace',
  'https://github.com/settings/personal-access-tokens',
  'https://github.com/settings/organizations',
  'https://github.com/settings/billing',

  // Extended no-UGC surface
  ...GITHUB_NO_USER_CONTENT_URLS
]));

let activeAudit;
let lastAudit = {};

function callTabs(method, ...args) {
  return new Promise((resolve, reject) => {
    chrome.tabs[method](...args, (result) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message || `tabs_${method}_failed`));
      else resolve(result);
    });
  });
}

export function normalizeAutoAuditUrls(urls) {
  const result = new Set();
  for (const input of Array.isArray(urls) ? urls : []) {
    const url = parseGitHubUrl(input);
    if (!url) continue;
    url.hash = '';
    result.add(url.href);
    if (result.size === MAX_AUDIT_URLS) break;
  }
  return [...result];
}

async function resolveAutoAuditUrls(urls) {
  if (Array.isArray(urls) && urls.length) return normalizeAutoAuditUrls(urls);
  const tabs = await callTabs('query', { active: true, currentWindow: true, url: GITHUB_TAB_PATTERNS });
  const activeTab = tabs?.find((tab) => Number.isInteger(tab.id));
  let dynamic = [];
  if (activeTab) {
    try {
      const response = await callTabs('sendMessage', activeTab.id, { type: 'ghruBuildAutoAuditUrls' });
      if (response?.ok && Array.isArray(response.urls)) dynamic = response.urls;
    } catch {
      // A matching tab can be loading or have no content script.
    }
  }
  return normalizeAutoAuditUrls([...dynamic, ...AUTO_AUDIT_DEFAULT_URLS]);
}

function waitForAuditTab(tabId, signal) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => finish(false), 15000);
    const onAbort = () => finish(false);
    const onRemoved = (removedId) => {
      if (removedId === tabId) finish(false);
    };
    const onUpdated = (updatedId, change, tab) => {
      if (updatedId === tabId && change.status === 'complete') finish(!!parseGitHubUrl(tab.url));
    };
    function finish(ready) {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      chrome.tabs.onRemoved.removeListener(onRemoved);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      resolve(ready);
    }
    signal.addEventListener('abort', onAbort, { once: true });
    chrome.tabs.onRemoved.addListener(onRemoved);
    chrome.tabs.onUpdated.addListener(onUpdated);
    if (signal.aborted) finish(false);
    else callTabs('get', tabId).then((tab) => {
      if (tab.status === 'complete') finish(!!parseGitHubUrl(tab.url));
    }, () => finish(false));
  });
}

function dwell(ms, signal) {
  return new Promise((resolve) => {
    const timer = setTimeout(finish, ms);
    function finish() {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    }
    signal.addEventListener('abort', finish, { once: true });
    if (signal.aborted) finish();
  });
}

async function requestAuditScan(tabId, signal) {
  let attempts = 0;
  while (!signal.aborted && attempts < 8) {
    attempts += 1;
    try {
      const response = await callTabs('sendMessage', tabId, { type: 'ghruForceScan' });
      if (response?.ok) return true;
    } catch {
      // The content script can still be getting its settings after the tab reports complete.
    }
    if (attempts < 8) await dwell(250, signal);
  }
  return false;
}

function summarizeRun(run, status) {
  return {
    startedAt: run.startedAt,
    finishedAt: new Date().toISOString(),
    completed: run.completed,
    total: run.total,
    status
  };
}

async function readHistory() {
  const local = await storageGet('local', { [LOCAL_AUDIT_HISTORY_KEY]: [] });
  const entries = local[LOCAL_AUDIT_HISTORY_KEY];
  return Array.isArray(entries) ? entries.slice(0, MAX_AUDIT_HISTORY) : [];
}

async function appendHistory(entry) {
  const history = await readHistory();
  await storageSet('local', {
    [LOCAL_AUDIT_HISTORY_KEY]: [entry, ...history.filter((row) => row?.startedAt !== entry.startedAt)]
      .slice(0, MAX_AUDIT_HISTORY)
  });
}

async function closeAuditTab(tabId) {
  if (!Number.isInteger(tabId)) return;
  try {
    await callTabs('remove', tabId);
  } catch {
    // The browser or the user may already have closed the audit tab.
  }
}

export async function recoverInterruptedAudit() {
  if (activeAudit || !chrome.storage.session) return;
  const session = await storageGet('session', { [SESSION_ACTIVE_AUDIT_KEY]: null });
  const previous = session[SESSION_ACTIVE_AUDIT_KEY];
  if (!previous?.startedAt) return;
  await closeAuditTab(previous.tabId);
  const entry = summarizeRun(previous, 'interrupted');
  await appendHistory(entry);
  lastAudit = entry;
  await storageRemove('session', SESSION_ACTIVE_AUDIT_KEY);
}

async function persistActiveAudit(run) {
  if (!chrome.storage.session) return;
  const { startedAt, completed, total, tabId } = run;
  await storageSet('session', { [SESSION_ACTIVE_AUDIT_KEY]: { startedAt, completed, total, tabId } });
}

async function runAudit(run, urls, dwellMs) {
  const { signal } = run.controller;
  let status = 'failed';
  try {
    const tab = await callTabs('create', { url: 'about:blank', active: false });
    run.tabId = tab.id;
    await persistActiveAudit(run);
    for (const [index, url] of urls.entries()) {
      if (signal.aborted) break;
      run.currentIndex = index + 1;
      run.currentUrl = url;
      await callTabs('update', run.tabId, { url });
      if (await waitForAuditTab(run.tabId, signal) && await requestAuditScan(run.tabId, signal)) {
        run.completed += 1;
      }
      await persistActiveAudit(run);
      await dwell(dwellMs, signal);
    }
    if (signal.aborted) status = 'stopped';
    else if (run.completed === run.total) status = 'completed';
    else if (run.completed) status = 'partial';
  } finally {
    await closeAuditTab(run.tabId);
    const entry = summarizeRun(run, signal.aborted ? 'stopped' : status);
    try {
      await appendHistory(entry);
      if (chrome.storage.session) await storageRemove('session', SESSION_ACTIVE_AUDIT_KEY);
    } finally {
      lastAudit = { ...entry, currentIndex: run.currentIndex };
      activeAudit = undefined;
    }
  }
}

export function getAuditSettings(tabId, settings) {
  if (activeAudit?.tabId !== tabId || !Number.isInteger(tabId)) return settings;
  return { ...settings, enabled: true, collectUntranslated: true, collectorRelaxedMode: false, strictUiOnlyMode: true };
}

export async function getAutoAuditState() {
  const history = await readHistory();
  const current = activeAudit || (lastAudit.startedAt ? lastAudit : history[0]) || {};
  return {
    running: !!activeAudit,
    currentIndex: current.currentIndex || current.completed || 0,
    total: current.total || 0,
    currentUrl: current.currentUrl || '',
    startedAt: current.startedAt || '',
    finishedAt: current.finishedAt || '',
    history
  };
}

export async function stopAutoAudit() {
  activeAudit?.controller.abort();
  return getAutoAuditState();
}

export async function startAutoAudit(requestedUrls, dwellMs) {
  if (activeAudit) return { ok: false, error: 'auto_audit_already_running', state: await getAutoAuditState() };
  const urls = await resolveAutoAuditUrls(requestedUrls);
  if (!urls.length) return { ok: false, error: 'auto_audit_no_urls' };
  const run = {
    controller: new AbortController(),
    currentIndex: 0,
    currentUrl: '',
    total: urls.length,
    completed: 0,
    startedAt: new Date().toISOString(),
    tabId: null
  };
  activeAudit = run;
  runAudit(run, urls, Math.max(1500, Math.min(15000, dwellMs || 3500))).catch(() => {});
  return { ok: true, state: await getAutoAuditState() };
}
