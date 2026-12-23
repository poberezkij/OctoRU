#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");
const { testInlineEdit } = require("./inline-edit.cjs");
const { assertOptionsLayout } = require("./options-layout.cjs");

const projectDir = path.resolve(__dirname, "../..");
const extensionDir = path.resolve(process.env.OCTORU_EXTENSION_DIR || projectDir);

async function verifyText(page, selector, expected) {
  await page.waitForFunction(({ selector, expected }) => document.querySelector(selector)?.textContent.trim() === expected, { selector, expected });
}

async function send(page, type) {
  const response = await page.evaluate((type) => chrome.runtime.sendMessage({ type }), type);
  assert.equal(response.ok, true, JSON.stringify(response));
  return response;
}

async function downloadJson(page, selector) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator(selector).click()]);
  return JSON.parse(await fs.promises.readFile(await download.path(), "utf8"));
}

async function capture(page, name) {
  const directory = process.env.OCTORU_UI_SCREENSHOTS;
  if (!directory) return;
  await fs.promises.mkdir(directory, { recursive: true });
  await page.screenshot({ path: path.join(directory, `${name}.png`), fullPage: true });
}

async function verifyPopupLayout(page, expectedRows) {
  const layout = await page.locator(".popup .metrics").evaluate((metrics) => {
    const rows = new Set();
    const labelsFit = [...metrics.children].every((metric) => {
      const cell = metric.getBoundingClientRect();
      rows.add(cell.top);
      const range = document.createRange();
      range.selectNodeContents(metric.querySelector("dt"));
      const label = range.getBoundingClientRect();
      const value = metric.querySelector("dd").getBoundingClientRect();
      return label.left >= cell.left && label.right <= cell.right
        && (label.right <= value.left || label.bottom <= value.top);
    });
    const root = document.documentElement;
    return { rows: rows.size, labelsFit, width: root.clientWidth, scrollWidth: root.scrollWidth };
  });
  assert.equal(layout.scrollWidth, layout.width, "Popup must not scroll horizontally");
  assert.ok(layout.labelsFit, "Metric labels must fit their cells and leave the values readable");
  assert.equal(layout.rows, expectedRows, "Popup metrics must reflow with the viewport");
}

async function smoke() {
  const profile = await fs.promises.mkdtemp(path.join(os.tmpdir(), "octoru-ui-"));
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel: "chromium",
      headless: process.env.OCTORU_HEADED !== "1",
      args: [`--disable-extensions-except=${extensionDir}`, `--load-extension=${extensionDir}`]
    });
    const worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker", { timeout: 10000 });
    const workerUrl = new URL(worker.url());
    const origin = `${workerUrl.protocol}//${workerUrl.host}`;

    const popup = await context.newPage();
    await popup.setViewportSize({ width: 350, height: 760 });
    await popup.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await popup.goto(`${origin}/popup.html`);
    const iconSizes = [16, 32, 48, 128];
    const packagedIcons = await popup.evaluate(async (sizes) => {
      const { icons, action } = chrome.runtime.getManifest();
      return Promise.all(sizes.map(async (size) => {
        const icon = new Image();
        icon.src = chrome.runtime.getURL(icons[size]);
        await icon.decode();
        return { width: icon.naturalWidth, height: icon.naturalHeight, matchesToolbar: icons[size] === action.default_icon[size] };
      }));
    }, iconSizes);
    assert.deepEqual(packagedIcons, iconSizes.map((size) => ({ width: size, height: size, matchesToolbar: true })));
    await verifyText(popup, "#enabledState", "Включён");
    await verifyText(popup, "#percent", "—");
    await popup.locator("#dictionaryState").waitFor({ state: "visible" });
    await verifyPopupLayout(popup, 1);
    await popup.getByRole("button", { name: "Открыть настройки" }).waitFor();
    await popup.getByRole("button", { name: "Сообщить о непереведённом тексте" }).waitFor();
    assert.equal(await popup.locator("#percentBar").evaluate((el) => el.offsetWidth), 0);
    assert.equal(await popup.locator("#toggle").evaluate((el) => getComputedStyle(el, "::before").transitionDuration), "0s");
    const light = await popup.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await capture(popup, "popup-light");
    await popup.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    const dark = await popup.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.notEqual(dark, light, "Popup follows the system color scheme");
    await popup.getByRole("switch", { name: "Перевод GitHub" }).press("Space");
    await verifyText(popup, "#enabledState", "Выключен");
    assert.equal(await popup.evaluate(() => document.activeElement.id), "toggle", "Keyboard focus stays on the switch");
    await capture(popup, "popup-dark");
    await popup.setViewportSize({ width: 215, height: 420 });
    await verifyPopupLayout(popup, 3);
    await capture(popup, "popup-dark-narrow");

    const options = await context.newPage();
    await options.setViewportSize({ width: 1100, height: 850 });
    await options.emulateMedia({ colorScheme: "light" });
    await options.goto(`${origin}/options.html`);
    await verifyText(options, "#enabledState", "Выключен");
    await options.waitForFunction(() => document.querySelector("#homeBundled").textContent !== "—");
    await verifyText(options, "#homePercent", "—");
    await verifyText(options, "#homeCustom", "0");
    assert.ok(await options.locator(".translation-art").evaluate(async (img) => {
      await img.decode();
      return img.naturalWidth > 0;
    }));
    await capture(options, "options-home-light");
    const nav = options.getByRole("navigation", { name: "Разделы настроек" });
    await nav.getByRole("link", { name: "Аудит", exact: true }).waitFor({ state: "hidden" });
    await options.getByRole("searchbox").fill("Автоматическая проверка");
    await verifyText(options, "#searchCount", "Нет совпадений. Попробуйте другое слово.");
    await options.getByRole("searchbox").press("Escape");
    await options.locator(".translation-panel a").click();
    await options.waitForFunction(() => document.activeElement.id === "translationTitle");
    await options.goBack();
    await options.locator("#homeTitle").waitFor();
    await options.getByRole("switch", { name: "Расширенный режим" }).press("Space");
    await nav.getByRole("link", { name: "Аудит", exact: true }).waitFor();

    await options.getByRole("searchbox").fill("подсказки");
    await options.locator("#searchResults").getByRole("link", { name: "Перевод", exact: true }).click();
    await options.getByRole("switch", { name: "Подсказки и подписи" }).uncheck();
    await options.locator("#save").click();
    await verifyText(options, "#status", "Настройки сохранены");
    let state = await send(options, "ghruGetSettings");
    assert.equal(state.settings.enabled, false, "Saving options preserves the current popup toggle");
    assert.equal(state.settings.translateAttributes, false);
    assert.equal(state.settings.adminMode, true);

    await options.getByRole("searchbox").fill("Свои переводы");
    await options.getByRole("searchbox").press("Enter");
    await options.waitForFunction(() => document.activeElement.id === "customTitle");
    const customTranslations = { "Extra toolbar label": "Подпись панели" };
    await options.locator("#dictionaryFile").setInputFiles({
      name: "translations.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(customTranslations))
    });
    await options.waitForFunction(() => document.getElementById("customDraftStatus").textContent.includes("Загружено записей"));
    assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, {}, "Import stays in the editor until saved");
    await options.locator("#dictionaryFile").setInputFiles({
      name: "other.json", mimeType: "application/json", buffer: Buffer.from('{"New":"Другой"}')
    });
    await options.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
    assert.deepEqual(JSON.parse(await options.locator("#customTranslations").inputValue()), customTranslations);
    await options.locator("#saveDictionary").click();
    await verifyText(options, "#status", "Переводы сохранены");
    await verifyText(options, "#homeCustom", "1");
    assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, customTranslations);
    assert.deepEqual(await downloadJson(options, "#exportDictionary"), customTranslations);
    await options.locator("#clearDictionary").press("Enter");
    await options.getByRole("dialog").getByRole("button", { name: "Отмена" }).waitFor();
    await options.keyboard.press("Escape");
    await options.waitForFunction(() => document.activeElement.id === "clearDictionary");
    await options.locator("#clearDictionary").click();
    await options.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
    assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, customTranslations);
    await options.locator("#customTranslations").fill("{}");
    await options.locator("#saveDictionary").click();
    await options.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
    assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, customTranslations);
    await options.locator("#dictionaryFile").setInputFiles({
      name: "invalid.json", mimeType: "application/json", buffer: Buffer.from('{"Extra toolbar label":42}')
    });
    await verifyText(options, "#status", "Значение для «Extra toolbar label» должно быть строкой");
    assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, customTranslations);

    const now = new Date().toISOString();
    await worker.evaluate(async ({ now }) => {
      await chrome.storage.local.set({
        ghru_coverage_v1: { updatedAt: now, sections: { settings: { translated: ["Save", "Settings"], untranslated: ["Extra settings label"] } } },
        ghru_coverage_history_v1: [{ at: now, translatedCount: 2, untranslatedCount: 1 }],
        ghru_untranslated_report_v1: {
          updatedAt: now,
          entries: {
            "Extra settings label": { count: 5, lastSeenAt: now, sections: { settings: 5 }, sources: { text: 5 }, urls: { "https://github.com/settings": 5 }, selectors: { ".settings-content": 5 } },
            "Extra issues label": { count: 2, lastSeenAt: now, sections: { issues: 2 }, sources: { text: 2 } }
          }
        }
      });
    }, { now });

    await nav.getByRole("link", { name: "Покрытие", exact: true }).click();
    await verifyText(options, "#percent", "67%");
    await verifyText(options, "#homePercent", "67%");
    assert.equal(await options.locator("#homePercentBar").getAttribute("stroke-dasharray"), "67 100");
    assert.equal(await options.locator("#percentBar").evaluate((el) => el.style.width), "67%");
    await options.locator("#coverageHistory progress").waitFor();
    assert.equal((await downloadJson(options, "#exportCoverage")).totals.total, 3);
    await capture(options, "options-coverage-light");
    await popup.setViewportSize({ width: 360, height: 600 });
    await popup.reload();
    await verifyText(popup, "#percent", "67%");
    await verifyPopupLayout(popup, 1);
    await capture(popup, "popup-coverage-dark");
    await popup.emulateMedia({ colorScheme: "light", forcedColors: "active", reducedMotion: "reduce" });
    await popup.locator("#toggle").focus();
    await verifyPopupLayout(popup, 1);
    await capture(popup, "popup-contrast");

    await nav.getByRole("link", { name: "Аудит", exact: true }).click();
    await options.getByText("Extra settings label", { exact: true }).waitFor();
    await options.locator("#reportSection").selectOption("settings");
    await options.locator("#reportFrequency").fill("3");
    await options.locator("#refreshUntranslated").click();
    await options.getByText("Extra issues label", { exact: true }).waitFor({ state: "hidden" });
    assert.equal((await downloadJson(options, "#exportUntranslated")).filteredCount, 1);

    await nav.getByRole("link", { name: "Диагностика", exact: true }).click();
    const diagnostic = await downloadJson(options, "#exportDiagnostics");
    assert.equal(diagnostic.coverage.totals.total, 3);
    assert.equal(JSON.stringify(diagnostic).includes("Extra settings label"), false);
    assert.equal(JSON.stringify(diagnostic).includes("Extra toolbar label"), false);

    await nav.getByRole("link", { name: "Хранилище", exact: true }).click();
    const backup = await downloadJson(options, "#exportBackup");
    assert.deepEqual(backup.customTranslations, customTranslations);
    backup.settings.translateAttributes = true;
    await options.locator("#backupFile").setInputFiles({
      name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup))
    });
    await options.getByRole("dialog").getByRole("button", { name: "Восстановить" }).click();
    await verifyText(options, "#status", "Резервная копия восстановлена");
    assert.equal((await send(options, "ghruGetSettings")).settings.translateAttributes, true);

    await options.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await nav.getByRole("link", { name: "Главная", exact: true }).click();
    await options.getByRole("heading", { name: "Главная", exact: true }).waitFor();
    await assertOptionsLayout(options, 1920);
    await capture(options, "options-home-dark-wide");
    await assertOptionsLayout(options, 430);
    assert.equal(await options.evaluate(() => getComputedStyle(document.body).backgroundColor), dark,
      "Options shares the popup theme");
    await capture(options, "options-home-dark-narrow");
    await options.setViewportSize({ width: 1200, height: 820 });
    for (const zoom of [1.25, 1.5, 2]) {
      const layout = await options.evaluate((zoom) => {
        document.documentElement.style.zoom = String(zoom);
        const title = document.querySelector(".panel-copy strong");
        const [first, second] = document.querySelectorAll(".overview-card");
        return {
          lines: title.offsetHeight / parseFloat(getComputedStyle(title).lineHeight),
          stacked: second.offsetTop >= first.offsetTop + first.offsetHeight,
          scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
      }, zoom);
      assert.ok(layout.lines <= 2.1, "The translation switch label stays readable with magnification");
      assert.ok(layout.stacked && !layout.scroll, "Summary panels reflow at reduced available width");
    }
    await capture(options, "options-home-magnified");
    await testInlineEdit({ context, worker, options, capture, verifyText, send });
    console.log("OK: extension UI (theme, settings, search, dictionary, coverage, filters, diagnostics, backups)");
  } finally {
    await context?.close();
    await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

smoke().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
