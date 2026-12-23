export const SYNC_SETTINGS_KEY = 'ghru_settings_v2';
export const LOCAL_CUSTOM_DICT_KEY = 'ghru_custom_dict_v2';
export const LOCAL_USER_CUSTOM_DICT_KEY = 'ghru_user_custom_dict_v1';
export const LOCAL_UNTRANSLATED_KEY = 'ghru_untranslated_v2';
export const LOCAL_UNTRANSLATED_REPORT_KEY = 'ghru_untranslated_report_v1';
export const LOCAL_COVERAGE_KEY = 'ghru_coverage_v1';
export const LOCAL_COLLECTOR_DEBUG_KEY = 'ghru_collector_debug_v1';
export const SYNC_MIGRATED_KEY = 'ghru_migrated_v2';
export const LOCAL_BUNDLED_DICT_VERSION_KEY = 'ghru_bundled_dict_version_v1';
export const LOCAL_BUNDLED_DICT_SNAPSHOT_KEY = 'ghru_bundled_dict_snapshot_v1';
export const BUNDLED_DICT_FILE = 'dictionary/generated/bundled-dictionary.json';
export const BUNDLED_DICT_META_FILE = 'dictionary/generated/dict-version.json';

export const COVERAGE_SECTION_KEYS = ['repo_home', 'issues', 'pr', 'settings', 'other'];
export const UNTRANSLATED_LIST_MAX = 8000;
export const UNTRANSLATED_REPORT_MAX_ENTRIES = 2500;
export const UNTRANSLATED_REPORT_MAX_CONTEXT = 8;

export const DEFAULT_SETTINGS = {
  enabled: true,
  translateAttributes: true,
  glossaryMode: false,
  collectUntranslated: false,
  strictUiOnlyMode: true,
  collectorRelaxedMode: false,
  debugCollector: false,
  adminMode: false
};

export const LOCAL_COVERAGE_HISTORY_KEY = 'ghru_coverage_history_v1';
export const LOCAL_AUDIT_HISTORY_KEY = 'ghru_audit_history_v1';
export const SESSION_ACTIVE_AUDIT_KEY = 'ghru_active_audit_v1';
