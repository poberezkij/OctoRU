"use strict";

const assert = require("node:assert/strict");
const { testLookup, testScopes } = require("./lookup.cjs");

const fixture = `<!doctype html><html lang="en"><title>OctoRU</title>
<style>
  :root {color-scheme:light dark; font:16px/1.5 system-ui}
  body {margin:0} header {padding:16px; border-bottom:1px solid #8886}
  nav {display:flex;gap:12px;flex-wrap:wrap}
  button,a {background:transparent; color:inherit; font:inherit; border:0; padding:4px; text-decoration:none}
  main {padding:16px}
</style>
<header><nav>
  <a id="pulls" href="/octo/sample/pulls"><span>Pull requests</span></a>
  <button id="settings" title="Settings">Settings</button>
  <button id="signin">Sign in</button>
</nav></header>
<main><article class="markdown-body"><h2>README</h2><button id="readme">Settings</button></article>
<pre><code id="code">Settings</code></pre><div class="comment-body" id="comment">Settings</div>
<input id="typing" aria-label="Query"></main></html>`;

async function testInlineEdit({ context, worker, options, capture, verifyText, send }) {
  const page = await context.newPage();
  const url = "https://github.com/octo/sample";
  page.setDefaultTimeout(5000);
  await page.route(url, (route) => route.fulfill({ contentType: "text/html", body: fixture }));
  await page.setViewportSize({ width: 820, height: 560 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await options.evaluate(() => chrome.runtime.sendMessage({
    type: "ghruSaveSettings", settings: { enabled: true, translateAttributes: true }, customTranslations: {}
  }));
  await page.goto(url);
  const gist = await context.newPage();
  const gistUrl = "https://gist.github.com/";
  await gist.route(gistUrl, (route) => route.fulfill({ contentType: "text/html", body: fixture }));
  await gist.goto(gistUrl);
  await verifyText(gist, "#pulls", "Запросы на слияние");
  await page.bringToFront();
  const cdp = await context.newCDPSession(page);
  async function accessible(role, name) {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const match = nodes.find((node) => !node.ignored && node.role?.value === role && node.name?.value === name);
    assert.ok(match, "Missing accessible " + role + " " + name);
    return match;
  }
  const marker = "html > [data-no-translate]";
  const waitClosed = () => page.locator(marker).waitFor({ state: "detached" });
  const control = (key) => page.keyboard.press(key);
  const open = async (selector) => {
    await page.locator(selector).click({ button: "right" });
    // Playwright cannot select items in native browser chrome. Invoke the same
    // handler from our extension origin, using the real tab and isolated script.
    await options.evaluate(async (url) => {
      const { menuId, openEditor } = await import("./src/background/inline-edit.mjs");
      const [tab] = await chrome.tabs.query({ url });
      await openEditor({ menuItemId: menuId, frameId: 0, pageUrl: url }, tab);
    }, page.url());
    await page.locator(marker).waitFor({ state: "attached" });
    assert.ok(await page.evaluate(() => document.activeElement.hasAttribute("data-no-translate")));
  };

  await verifyText(page, "#pulls", "Запросы на слияние");
  assert.ok(await worker.evaluate(() => chrome.contextMenus.onClicked.hasListeners()));
  await worker.evaluate(() => chrome.contextMenus.update("octoru-edit-translation", { enabled: true }));
  await testLookup({ page, control, marker, waitClosed, capture, accessible, verifyText });
  await capture(page, "before-editor-light");
  await page.setViewportSize({ width: 320, height: 480 });
  await capture(page, "before-editor-light-narrow");
  await page.setViewportSize({ width: 820, height: 560 });
  await page.keyboard.down("Alt");
  await verifyText(page, "#pulls", "Pull requests");
  assert.equal(await page.locator("#settings").getAttribute("title"), "Settings");
  await page.evaluate(() => {
    document.querySelector("#signin").textContent = "Settings";
    document.querySelector("nav").appendChild(document.createElement("button")).textContent = "Sign in";
  });
  await capture(page, "original-light");
  await page.keyboard.up("Alt");
  await verifyText(page, "#pulls", "Запросы на слияние");
  await verifyText(page, "#signin", "Настройки");
  await verifyText(page, "nav button:last-child", "Войти");
  assert.equal(await page.locator("#settings").getAttribute("title"), "Настройки");
  await page.locator("#typing").focus();
  await page.keyboard.down("Alt");
  await page.waitForTimeout(210);
  await verifyText(page, "#settings", "Настройки");
  await page.keyboard.up("Alt");
  await page.locator("#pulls").focus();
  await page.keyboard.down("Alt");
  await verifyText(page, "#pulls", "Pull requests");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await verifyText(page, "#pulls", "Запросы на слияние");
  await page.keyboard.up("Alt");

  await page.reload();
  await verifyText(page, "#pulls", "Запросы на слияние");
  await page.locator("#pulls").focus();
  await open("#pulls span");
  await capture(page, "editor-light");
  await accessible("dialog", "Изменить перевод");
  const input = await accessible("textbox", "Ваш перевод");
  assert.equal(input.value.value, "Запросы на слияние");
  assert.match(input.description.value, /Pull requests.*Ctrl\+Enter/);
  await page.setViewportSize({ width: 575, height: 350 });
  await capture(page, "editor-short");
  await page.setViewportSize({ width: 320, height: 480 });
  await capture(page, "editor-light-narrow");
  await page.setViewportSize({ width: 820, height: 560 });
  await page.keyboard.insertText("Не сохранять");
  await control("Escape");
  await waitClosed();
  assert.equal(await page.evaluate(() => document.activeElement.id), "pulls");
  assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, {});

  await open("#pulls span");
  await control("Backspace");
  await control("Control+Enter");
  await capture(page, "editor-invalid");
  await page.keyboard.insertText("Пул-реквесты");
  await control("Control+Enter");
  await waitClosed();
  await verifyText(page, "#pulls", "Пул-реквесты");
  assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, { "Pull requests": "Пул-реквесты" });
  await verifyText(gist, "#pulls", "Пул-реквесты");
  await options.waitForFunction(() => document.querySelector("#customTranslations").value.includes("Пул-реквесты"));
  await page.reload();
  await verifyText(page, "#pulls", "Пул-реквесты");
  await page.emulateMedia({ colorScheme: "dark" });
  await capture(page, "before-editor-dark");
  await page.setViewportSize({ width: 320, height: 480 });
  await capture(page, "before-editor-dark-narrow");
  await page.setViewportSize({ width: 820, height: 560 });
  await open("#pulls span");
  await capture(page, "editor-dark");
  await page.setViewportSize({ width: 1000, height: 820 });
  await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
  await capture(page, "editor-dark-zoom");
  await page.evaluate(() => { document.documentElement.style.zoom = ""; });
  await page.setViewportSize({ width: 320, height: 480 });
  await capture(page, "editor-dark-narrow");
  await page.emulateMedia({ colorScheme: "light", forcedColors: "active" });
  await capture(page, "editor-contrast");
  await page.emulateMedia({ colorScheme: "dark", forcedColors: "none" });
  await page.keyboard.insertText("Черновик");
  await control("Tab");
  await control("Enter");
  await capture(page, "editor-confirm");
  await accessible("dialog", "Сбросить перевод?");
  const cancel = await accessible("button", "Отмена");
  assert.ok(cancel.properties.some((p) => p.name === "focused" && p.value.value));
  await control("Escape");
  await capture(page, "editor-draft");
  assert.equal((await accessible("textbox", "Ваш перевод")).value.value, "Черновик");
  await control("Enter");
  await control("Enter");
  assert.ok(await page.locator(marker).count(), "Confirmation starts on Cancel");
  await control("Enter");
  await control("Tab");
  await control("Enter");
  await waitClosed();
  await verifyText(page, "#pulls", "Запросы на слияние");
  assert.deepEqual((await send(options, "ghruGetSettings")).customTranslations, {});
  await verifyText(gist, "#pulls", "Запросы на слияние");
  await gist.close();
  await testScopes({ page, options, open, control, capture, send, accessible, waitClosed, verifyText });
  for (const selector of ["#readme", "#code", "#comment"]) {
    await verifyText(page, selector, "Settings");
    await open(selector);
    await accessible("dialog", "Перевод недоступен");
    assert.deepEqual(await worker.evaluate(() => chrome.storage.session.getKeys().then(
      (keys) => keys.filter((key) => key.startsWith("ghru_edit_"))
    )), []);
    await control("Escape");
    await waitClosed();
  }
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.id = "new-label";
    button.textContent = "Example toolbar command";
    document.querySelector("nav").append(button);
  });
  await open("#new-label");
  await page.keyboard.insertText("Моя команда");
  await control("Control+Enter");
  await waitClosed();
  await verifyText(page, "#new-label", "Моя команда");
  await page.keyboard.down("Alt");
  await verifyText(page, "#new-label", "Example toolbar command");
  await options.evaluate(() => chrome.runtime.sendMessage({ type: "ghruToggleEnabled", enabled: false }));
  await page.keyboard.up("Alt");
  await verifyText(page, "#pulls", "Pull requests");
  await control("Alt+k");
  assert.equal(await page.locator(marker).count(), 0, "Disabled translation also disables lookup");
  await page.close();
  console.log("OK: Alt preview, edits, reset, persistence, keyboard and protected content");
}

module.exports = { testInlineEdit };
