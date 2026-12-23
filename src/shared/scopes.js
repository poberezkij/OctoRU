// Shared by the classic content scripts, the module worker and the options page.
(function (root) {
  "use strict";

  const names = Object.freeze({
    repo: "Код репозитория", issues: "Задачи", pr: "Запросы на слияние", settings: "Настройки",
    actions: "GitHub Actions", releases: "Релизы", security: "Безопасность", projects: "Проекты",
    discussions: "Обсуждения", wiki: "Вики", search: "Поиск", dashboard: "Главная GitHub",
    notifications: "Уведомления", gist: "Gist", general: "Другие страницы GitHub"
  });

  function section({ hostname, pathname }) {
    if (hostname === "gist.github.com") return "gist";
    const [first, second, tab] = pathname.toLowerCase().split("/").filter(Boolean);
    if (!first || first === "dashboard") return "dashboard";
    if (["settings", "notifications", "search"].includes(first)) return first;
    if (["orgs", "organizations", "users"].includes(first)) {
      return ["settings", "projects"].includes(tab) ? tab : "general";
    }
    if (!second) return "general";
    if (["issues", "labels", "milestones"].includes(tab)) return "issues";
    if (["pull", "pulls"].includes(tab)) return "pr";
    if (["settings", "actions", "security", "projects", "discussions", "wiki"].includes(tab)) return tab;
    if (["releases", "tags"].includes(tab)) return "releases";
    if (!tab || ["tree", "blob", "blame", "commits", "commit", "branches", "compare"].includes(tab)) return "repo";
    return "general";
  }

  function scopedKey(scope, key) {
    return "[" + scope + "] " + key;
  }

  function describe(key) {
    const parts = key.match(/^\[([a-z]+)\] (.+)$/s);
    return parts && Object.hasOwn(names, parts[1])
      ? { source: parts[2], scope: names[parts[1]] }
      : { source: key, scope: "Все разделы" };
  }

  root.OctoRUScopes = Object.freeze({ names, section, scopedKey, describe });
})(globalThis);
