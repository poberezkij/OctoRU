import {
  byId, callBackground, copyText, disableUntilReady, formatNumber, renderEnabled, renderMetrics, text, writeStatus
} from "./client.mjs";
import { buildUntranslatedIssue } from "./issue-report.mjs";

const toggle = byId("toggle");
const reportButton = byId("reportUntranslated");
const status = byId("status");
let enabled;

function applySettings(settings) {
  enabled = settings.enabled !== false;
  renderEnabled(enabled);
  toggle.checked = enabled;
  toggle.disabled = false;
  byId("pageTips").hidden = !enabled;
  const strict = byId("strictState");
  strict.textContent = settings.strictUiOnlyMode !== false ? "Только интерфейс" : "Строгий режим выключен";
  strict.hidden = false;
}

async function refresh() {
  try {
    const { settings, coverage, dictionary } = await callBackground("ghruGetDashboard");
    applySettings(settings);
    renderMetrics(coverage?.totals);
    text("coverageInfo", coverage?.totals?.total > 0 ? "По строкам на посещённых страницах" : "Статистика появится при посещении GitHub с включённым переводом.");
    if (Number.isFinite(dictionary?.bundledCount)) {
      text("dictionaryState", `Записей: ${formatNumber(dictionary.bundledCount)}`);
      byId("dictionaryState").hidden = false;
    }
  } catch (error) {
    text("enabledState", "Недоступно");
    byId("enabledState").dataset.state = "error";
    writeStatus(status, `Не удалось загрузить данные. ${error.message}`, "error");
  }
}

text("extensionVersion", `v${chrome.runtime.getManifest().version}`);
void refresh();

toggle.addEventListener("change", async () => {
  const requested = toggle.checked;
  const restore = disableUntilReady(toggle);
  try {
    const response = await callBackground("ghruToggleEnabled", { enabled: requested });
    enabled = response.enabled === true;
    writeStatus(status, "");
  } catch {
    writeStatus(status, "Не удалось переключить перевод. Попробуйте ещё раз.", "error");
  } finally {
    renderEnabled(enabled);
    toggle.checked = enabled;
    byId("pageTips").hidden = !enabled;
    restore();
  }
});

byId("openOptions").addEventListener("click", async () => {
  try {
    await chrome.runtime.openOptionsPage();
  } catch {
    writeStatus(status, "Не удалось открыть настройки.", "error");
  }
});

reportButton.addEventListener("click", async () => {
  const restore = disableUntilReady(reportButton);
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https:\/\/(?:gist\.)?github\.com\//.test(tab.url || "")) {
      writeStatus(status, "Откройте страницу GitHub и выделите строку интерфейса.", "error");
      return;
    }
    const response = await chrome.tabs.sendMessage(tab.id, { type: "ghruBuildUntranslatedReport" });
    if (response?.reason === "protected_selection") {
      writeStatus(status, "Выделите элемент интерфейса GitHub. README и другой авторский текст защищены.", "error");
      return;
    }
    const issue = buildUntranslatedIssue(
      response?.selectedText,
      response?.pageUrl || tab.url,
      navigator.userAgent
    );
    if (!issue) {
      writeStatus(status, "Выделите непереведённую строку интерфейса.", "error");
      return;
    }
    const copied = await copyText(issue.reportText).then(() => true, () => false);
    await chrome.tabs.create({ url: issue.issueUrl });
    writeStatus(status, copied ? "Черновик открыт, текст скопирован." : "Черновик открыт.", "ok");
  } catch {
    writeStatus(status, "Не удалось прочитать вкладку GitHub. Обновите страницу и попробуйте ещё раз.", "error");
  } finally {
    restore();
  }
});
