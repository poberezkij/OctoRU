(function (root) {
  "use strict";

  const api = root.OctoRUContent;
  const SETTINGS_DEFAULTS = {
    enabled: true,
    translateAttributes: true,
    glossaryMode: false,
    collectUntranslated: false,
    strictUiOnlyMode: true,
    collectorRelaxedMode: false,
    debugCollector: false,
    adminMode: false
  };
  const syncSettingsKey = "ghru_settings_v2";
  const localDictionaryKey = "ghru_custom_dict_v2";

  let settings = SETTINGS_DEFAULTS;
  let currentPath = location.pathname;
  let reloadGeneration = 0;
  const getSettings = () => settings;
  const getBody = () => document.body;

  const engine = api.createTranslationEngine({
    defaults: root.GHRU_DEFAULT_TRANSLATIONS || {},
    glossary: root.GHRU_GLOSSARY_TERMS || {},
    dynamicRules: root.ghruApplyDynamicRules,
    detectCoverageSection: api.detectCoverageSection
  });
  const protection = api.createUiProtection(getSettings);
  const collector = api.createCollector({ getSettings, bgSend, protection });
  const relativeTime = api.createRelativeTimeLocalizer({ engine, protection });
  const dom = api.createDomTranslator({ getSettings, engine, protection, collector, relativeTime });
  const scheduler = api.createDomScheduler({ getSettings, getBody, protection, dom, relativeTime });

  function bgSend(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          resolve(chrome.runtime.lastError ? null : response);
        });
      } catch {
        resolve(null);
      }
    });
  }

  function getSettingsFromResponse(response) {
    return {
      ...SETTINGS_DEFAULTS,
      ...response.settings,
      customTranslations: response.effectiveTranslations || response.customTranslations || {}
    };
  }

  async function loadSettings() {
    const response = await bgSend({ type: "ghruGetSettings" });
    if (response?.ok) return getSettingsFromResponse(response);
    try {
      const sync = await chrome.storage.sync.get({ ...SETTINGS_DEFAULTS, [syncSettingsKey]: null, customTranslations: {} });
      const local = await chrome.storage.local.get(localDictionaryKey);
      const { [syncSettingsKey]: persisted, customTranslations: legacyCustom, ...legacySettings } = sync;
      const custom = local[localDictionaryKey] ?? legacyCustom;
      return {
        ...SETTINGS_DEFAULTS,
        ...(persisted || legacySettings),
        customTranslations: custom && typeof custom === "object" && !Array.isArray(custom) ? custom : {}
      };
    } catch {
      return SETTINGS_DEFAULTS;
    }
  }

  function start() {
    if (!settings.enabled) return;
    scheduler.start();
    protection.clearContextCaches();
    dom.translateSubtree(getBody());
  }

  function refreshPage() {
    if (!settings.enabled) return;
    if (currentPath !== location.pathname) {
      currentPath = location.pathname;
      scheduler.stop();
      dom.revertSubtree(getBody());
    }
    scheduler.start();
    scheduler.enqueue(getBody());
  }

  async function reload() {
    const generation = ++reloadGeneration;
    const response = await bgSend({ type: "ghruGetSettings" });
    if (generation !== reloadGeneration || !response?.ok) return;
    scheduler.stop();
    relativeTime.stop();
    collector.clear();
    dom.revertSubtree(getBody());
    settings = getSettingsFromResponse(response);
    engine.configure(settings);
    start();
  }

  function buildUntranslatedReport() {
    const selection = window.getSelection?.();
    const selectedText = String(selection?.toString() || "").trim();
    if (selectedText && selection.rangeCount) {
      const range = selection.getRangeAt(0);
      const isElementProtected = (node) => {
        const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
        return protection.isBlacklistedElement(element) ||
          protection.isRepositoryCardUserContentContext(element) ||
          protection.isRepositoryIdentityText(selectedText, element);
      };
      protection.clearContextCaches();
      const scanRoot = range.commonAncestorContainer;
      const walker = document.createTreeWalker(scanRoot, NodeFilter.SHOW_TEXT);
      let node;
      if (isElementProtected(scanRoot)) return { ok: false, reason: "protected_selection" };
      while ((node = walker.nextNode())) {
        if (range.intersectsNode(node) && isElementProtected(node)) {
          return { ok: false, reason: "protected_selection" };
        }
      }
    }
    return { ok: true, selectedText, pageUrl: location.origin + location.pathname };
  }

  function dispatch(message, sender, reply) {
    if (sender?.id !== chrome.runtime.id) return false;
    if (message?.type === "ghruReload") {
      void reload();
    } else if (message?.type === "ghruForceScan") {
      refreshPage();
      reply({ ok: settings.enabled });
    } else if (message?.type === "ghruBuildAutoAuditUrls") {
      reply({ ok: true, urls: api.buildGithubCommonUrlsAuto() });
    } else if (message?.type === "ghruBuildUntranslatedReport") {
      reply(buildUntranslatedReport());
    }
    return false;
  }

  async function init() {
    settings = await loadSettings();
    engine.configure(settings);
    chrome.runtime.onMessage.addListener(dispatch);
    api.attachSpaHooks(refreshPage);
    window.addEventListener("pagehide", () => {
      scheduler.stop();
      relativeTime.stop();
      collector.clear();
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) start();
    });
    start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    void init();
  }
})(globalThis);
