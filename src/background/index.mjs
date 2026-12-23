import { recoverInterruptedAudit } from './audit.mjs';
import { ensureBundledCustomDict } from './dictionary.mjs';
import { broadcastToGitHubTabs, setBadge } from './github.mjs';
import { registerEditor } from './inline-edit.mjs';
import { registerMessages } from './messaging.mjs';
import { removeLegacyDiagnosticSamples } from './reports.mjs';
import { migrateSettings, readSettings } from './settings.mjs';
import { createOperationQueue } from './storage.mjs';

const enqueue = createOperationQueue();
let initialized = false;
let dictionaryReady = false;

async function refreshDictionary() {
  const changed = await ensureBundledCustomDict();
  dictionaryReady = true;
  return changed;
}

async function ensureReady() {
  if (initialized) return;
  await migrateSettings();
  await removeLegacyDiagnosticSamples();
  await recoverInterruptedAudit();
  const settings = await readSettings();
  await setBadge(settings.enabled);
  initialized = true;
}

async function ensureRuntime() {
  await ensureReady();
  if (dictionaryReady) return;
  try {
    if (await refreshDictionary()) broadcastToGitHubTabs({ type: 'ghruReload' });
  } catch (error) {
    // Keep the last persisted dictionary or content script's bootstrap translations.
    console.warn('OctoRU bundled dictionary could not be prepared', error?.message);
  }
}

function initialize() {
  enqueue(ensureRuntime).catch((error) => console.warn('OctoRU initialization failed', error?.message));
}

chrome.runtime.onInstalled.addListener(initialize);
chrome.runtime.onStartup?.addListener(initialize);
registerEditor(enqueue, ensureRuntime);
registerMessages({ ensureReady: ensureRuntime, refreshDictionary, enqueue });
