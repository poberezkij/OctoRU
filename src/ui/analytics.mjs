import { byId, formatDate, formatNumber, formatPercent, renderMetrics, text } from "./client.mjs";

const sectionNames = {
  repo_home: "Репозитории", issues: "Задачи", pr: "Запросы на слияние",
  settings: "Настройки", other: "Прочее"
};
const auditStatuses = {
  completed: "Завершена", stopped: "Остановлена", interrupted: "Прервана", partial: "Частично выполнена", failed: "Ошибка"
};

function element(tag, content) {
  const node = document.createElement(tag);
  if (content instanceof Node) node.append(content);
  else if (content !== undefined) node.textContent = content;
  return node;
}

function empty(container, message) {
  const node = element("p", message);
  node.className = "empty small";
  container.replaceChildren(node);
}

function renderTable(container, caption, headings, rows) {
  const table = element("table");
  const title = element("caption", caption);
  title.className = "visually-hidden";
  const thead = element("thead");
  const header = element("tr");
  for (const heading of headings) {
    const th = element("th", heading);
    th.scope = "col";
    header.append(th);
  }
  thead.append(header);
  const tbody = element("tbody");
  for (const cells of rows) {
    const row = element("tr");
    for (const cell of cells) row.append(element("td", cell));
    tbody.append(row);
  }
  table.append(title, thead, tbody);
  const wrap = element("div");
  wrap.className = "table-wrap";
  wrap.append(table);
  container.replaceChildren(wrap);
}

export function renderCoverageSummary(coverage = {}) {
  renderMetrics(coverage.totals, ["homePercent", "homeTranslated", "homeUntranslated"]);
  renderMetrics(coverage.totals);
  const info = coverage.totals?.total > 0
    ? `Обновлено ${formatDate(coverage.updatedAt)}`
    : "Статистика появится при посещении GitHub с включённым переводом.";
  text("homeCoverageInfo", info);
  text("coverageInfo", info);
}

export function renderCoverage(coverage = {}) {
  renderCoverageSummary(coverage);
  const dashboard = byId("coverageDashboard");
  const rows = Object.entries(sectionNames).flatMap(([key, title]) => {
    const row = coverage.sections?.[key];
    if (!row?.total) return [];
    return [[title, formatPercent(row.percent), formatNumber(row.translatedCount), formatNumber(row.untranslatedCount)]];
  });
  if (rows.length) renderTable(dashboard, "Покрытие по разделам", ["Раздел", "Доля", "Переведено", "Пропущено"], rows);
  else empty(dashboard, "Откройте страницы GitHub, чтобы собрать статистику.");

  const history = byId("coverageHistory");
  const points = (coverage.history || []).filter((row) => row.total > 0).slice()
    .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 10);
  if (!points.length) {
    empty(history, "Точки сравнения появятся после сбора статистики.");
    return;
  }
  const list = element("ol");
  list.className = "history-list small";
  for (const point of points) {
    const timestamp = formatDate(point.at);
    const progress = element("progress");
    progress.max = 100;
    progress.value = point.percent;
    progress.setAttribute("aria-label", `Покрытие на ${timestamp}`);
    const item = element("li");
    item.append(element("span", timestamp), progress, element("span", formatPercent(point.percent)));
    list.append(item);
  }
  history.replaceChildren(list);
}

export function renderAuditHistory(history, status) {
  const container = byId("auditHistory");
  const rows = (history || []).filter((row) => !status || row.status === status);
  if (!rows.length) {
    empty(container, status ? "Проверок с таким статусом пока нет." : "История проверок пока пуста.");
    return;
  }
  renderTable(container, "История проверок GitHub", ["Начало", "Страницы", "Статус"], rows.map((row) => [
    formatDate(row.startedAt),
    `${formatNumber(row.completed)} / ${formatNumber(row.total)}`,
    auditStatuses[row.status] || row.status
  ]));
}

function counterText(counter, names = {}) {
  return Object.entries(counter || {}).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([key, count]) => `${Object.hasOwn(names, key) ? names[key] : key} · ${formatNumber(count)}`).join(", ") || "—";
}

function reportContext(row) {
  const details = element("details");
  details.append(
    element("summary", "Контекст"),
    element("p", `Разделы: ${counterText(row.sections, sectionNames)}`),
    element("p", `Источники: ${counterText(row.sources)}`),
    element("p", `URL: ${counterText(row.urls)}`),
    element("p", `Селекторы: ${counterText(row.selectors)}`)
  );
  return details;
}

export function renderUntranslated(report = {}) {
  const entries = report.entries || [];
  const filtered = report.filteredCount ?? report.totalUnique ?? 0;
  text("reportCount", `Показано ${formatNumber(entries.length)} из ${formatNumber(filtered)} строк по фильтру · Всего ${formatNumber(report.totalUnique ?? entries.length)}`);
  const container = byId("untranslated");
  if (!entries.length) {
    empty(container, "Подходящих строк нет.");
    return;
  }
  renderTable(container, "Пропущенные строки интерфейса", ["Строка", "Частота", "Последнее появление", "Данные"], entries.map((row) => [
    row.key, formatNumber(row.count), formatDate(row.lastSeenAt), reportContext(row)
  ]));
}

export function renderCollectorDebug(debug = {}) {
  const container = byId("collectorDebugDashboard");
  const rows = Object.entries(debug.reasons || {}).sort((a, b) => b[1] - a[1]);
  if (!rows.length) {
    empty(container, "Причины исключения ещё не собраны.");
    return;
  }
  renderTable(container, "Отладка сборщика", ["Причина", "Частота"], rows.map(([reason, count]) => [
    reason, formatNumber(count)
  ]));
}

export function formatCoverageReport(coverage, section) {
  const keys = section ? [section] : Object.keys(sectionNames);
  const heading = [
    "OctoRU · Покрытие перевода",
    `Обновлено: ${formatDate(coverage.updatedAt)}`,
    `Всего переведено: ${coverage.totals?.translatedCount ?? 0} из ${coverage.totals?.total ?? 0}`,
    ""
  ];
  for (const key of keys) {
    const row = coverage.sections?.[key] || {};
    heading.push(
      `[${key}] ${sectionNames[key]} · ${row.translatedCount ?? 0} из ${row.total ?? 0}`,
      ...(row.untranslated || []).map((value) => `- ${value}`), ""
    );
  }
  return heading.join("\n");
}

export function formatUntranslatedReport(report) {
  return [
    "OctoRU · Пропущенные строки",
    `Показано ${report.entries.length} из ${report.filteredCount ?? report.totalUnique ?? 0}`,
    `Обновлено: ${formatDate(report.updatedAt)}`,
    "",
    ...report.entries.flatMap((row) => [
      `[${row.count}] ${row.key}`,
      `  Раздел: ${counterText(row.sections, sectionNames)}`,
      `  Источник: ${counterText(row.sources)}`,
      `  URL: ${counterText(row.urls)}`,
      `  Селектор: ${counterText(row.selectors)}`,
      `  Последнее появление: ${formatDate(row.lastSeenAt)}`, ""
    ])
  ].join("\n");
}
