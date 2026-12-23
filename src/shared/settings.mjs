export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  translateAttributes: true,
  glossaryMode: false,
  collectUntranslated: false,
  strictUiOnlyMode: true,
  collectorRelaxedMode: false,
  debugCollector: false,
  adminMode: false
});

export const SETTING_KEYS = Object.freeze(Object.keys(DEFAULT_SETTINGS));
