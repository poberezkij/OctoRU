"use strict";

const assert = require("node:assert/strict");

async function testLookup({ page, control, marker, waitClosed, capture, accessible, verifyText }) {
  const hint = page.locator(marker);
  await page.locator("#pulls span").hover();
  await page.keyboard.down("Shift");
  await hint.waitFor({ state: "attached" });
  await accessible("tooltip", "EN Pull requests RU Запросы на слияние");
  await capture(page, "hint-light");
  await page.keyboard.up("Shift");
  await waitClosed();
  await page.locator("#code").hover();
  await page.keyboard.down("Shift");
  await page.waitForTimeout(100);
  assert.equal(await hint.count(), 0, "Code must not receive an OctoRU tooltip");
  await page.keyboard.up("Shift");

  await page.locator("#typing").focus();
  await control("Alt+k");
  assert.equal(await hint.count(), 0, "Typing must not open search");
  await page.locator("#pulls").focus();
  await control("Alt+k");
  await accessible("textbox", "Поиск по оригиналу");
  await page.keyboard.insertText("sEtTings");
  await accessible("status", "1 из 1. Settings → Настройки");
  await capture(page, "lookup-light");
  await page.mouse.click(408, 486, { button: "right" });
  assert.equal((await accessible("textbox", "Поиск по оригиналу")).value.value, "sEtTings");
  await page.emulateMedia({ colorScheme: "dark" });
  await capture(page, "lookup-dark");
  await page.emulateMedia({ colorScheme: "light" });
  await page.evaluate(() => {
    const added = document.createElement("button");
    added.textContent = "Settings";
    added.id = "second";
    added.style.marginTop = "1000px";
    document.body.append(added);
  });
  await verifyText(page, "#second", "Настройки");
  await page.waitForTimeout(350);
  await control("Enter");
  await accessible("status", "2 из 2. Settings → Настройки");
  assert.ok(await page.evaluate(() => window.scrollY > 0));
  await control("Shift+Enter");
  await accessible("status", "1 из 2. Settings → Настройки");
  await page.setViewportSize({ width: 320, height: 480 });
  await capture(page, "lookup-light-narrow");
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.evaluate(() => document.querySelector("#second").remove());
  await control("Control+a");
  await page.keyboard.insertText("pull req");
  await accessible("status", "1 из 1. Pull requests → Запросы на слияние");
  await capture(page, "lookup-dark-narrow");
  await control("Control+a");
  await page.keyboard.insertText("ZZ unavailable");
  await capture(page, "lookup-empty");
  await control("Escape");
  await waitClosed();
  assert.equal(await page.evaluate(() => document.activeElement.id), "pulls");
  await page.locator("#pulls span").hover();
  await page.keyboard.down("Shift");
  await hint.waitFor({ state: "attached" });
  await capture(page, "hint-dark-narrow");
  await page.keyboard.up("Shift");
  await waitClosed();
  await page.setViewportSize({ width: 820, height: 560 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
}

async function testScopes({ page, options, open, control, capture, send, accessible, waitClosed, verifyText }) {
  const move = async (path) => page.evaluate((path) => {
    history.pushState(null, "", path);
    if (!window.navigation) document.dispatchEvent(new Event("turbo:load"));
  }, path);
  await options.evaluate(() => chrome.runtime.sendMessage({ type: "ghruClearHistory" }));
  await open("#settings");
  await page.keyboard.insertText("Мои настройки");
  await control("Control+Enter");
  await waitClosed();
  await verifyText(page, "#settings", "Мои настройки");
  await move("/octo/sample/issues");
  await verifyText(page, "#settings", "Мои настройки");
  await open("#settings");
  await control("Shift+Tab");
  await control("ArrowDown");
  await control("Tab");
  assert.match((await accessible("combobox", "Применять")).value.value, /Задачи/);
  await control("Control+a");
  await page.keyboard.insertText("Параметры задач");
  await capture(page, "editor-section");
  await control("Control+Enter");
  await waitClosed().catch(async (error) => {
    await capture(page, "failed-scope");
    throw error;
  });
  await verifyText(page, "#settings", "Параметры задач");
  assert.equal(await page.locator("#settings").getAttribute("title"), "Параметры задач");
  assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, {
    Settings: "Мои настройки", "[issues] Settings": "Параметры задач"
  });
  await move("/octo/sample/pulls");
  await verifyText(page, "#settings", "Мои настройки");
  await move("/another/repo/issues/5");
  await verifyText(page, "#settings", "Параметры задач");
  await open("#settings");
  assert.match((await accessible("combobox", "Применять")).value.value, /Задачи/);
  await control("Escape");
  await waitClosed();
  await options.setViewportSize({ width: 1140, height: 820 });
  await options.emulateMedia({ colorScheme: "light" });
  await options.evaluate(() => {
    document.documentElement.style.zoom = "";
    location.hash = "dictionary";
  });
  const first = options.locator("#editHistory li").first();
  await first.getByText("Параметры задач", { exact: true }).waitFor();
  await capture(options, "history-light");
  await options.setViewportSize({ width: 360, height: 760 });
  await capture(options, "history-light-narrow");
  await options.setViewportSize({ width: 1140, height: 820 });
  await options.emulateMedia({ colorScheme: "dark" });
  await capture(options, "history-dark");
  await options.setViewportSize({ width: 360, height: 760 });
  await capture(options, "history-dark-narrow");
  await first.getByRole("button", { name: /Отменить добавление/ }).click();
  await capture(options, "history-confirm");
  await options.getByRole("dialog").getByRole("button", { name: "Удалить" }).click();
  await verifyText(page, "#settings", "Мои настройки");
  await first.getByText("Удалено", { exact: true }).waitFor();
  await first.getByRole("button").click();
  await options.getByRole("dialog").getByRole("button", { name: "Восстановить" }).click();
  await verifyText(page, "#settings", "Параметры задач");
  await options.locator("#clearEdits").click();
  await options.getByRole("dialog").getByRole("button", { name: "Очистить" }).click();
  await options.locator("#editHistory").waitFor({ state: "hidden" });
  assert.deepEqual((await send(options, "ghruGetHistory")).entries, []);
  assert.equal((await send(options, "ghruGetSettings")).customTranslations["[issues] Settings"], "Параметры задач");
  await move("/octo/sample");
  await verifyText(page, "#settings", "Мои настройки");
  console.log("OK: Alt+K, Shift hints, contextual overrides, history and undo across SPA routes");
}

module.exports = { testLookup, testScopes };
