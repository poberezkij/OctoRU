#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const { chromium } = require("playwright");
const { verifyReleaseZip } = require("../../scripts/test-release-zip");

const source = process.argv[2];
if (!source) throw new Error("Usage: npm run test:e2e:upgrade -- <baseline-checkout>");

const baseline = path.resolve(source);
const textKey = "Temporary UI phrase for upgrade";
const custom = { Save: "Мой перевод кнопки" };

function writeExtension(dir, entries) {
  for (const { file, bytes } of entries) {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
  }
}

async function setEnabled(context, id, enabled) {
  const manager = await context.newPage();
  try {
    await manager.goto("chrome://extensions/");
    const toggle = manager.locator(`extensions-item#${id} #enableToggle`);
    await toggle.waitFor({ timeout: 15000 });
    const checked = () => toggle.evaluate((control) => control.checked);
    if (await checked() === enabled) return;
    // The extension list can shift during the manager's first paint.
    // Activate the focused control instead of relying on pointer coordinates.
    await toggle.focus();
    await toggle.press("Space");
    // Chromium updates the manager asynchronously after enabling or disabling the extension.
    const deadline = Date.now() + 10000;
    while (await checked() !== enabled) {
      if (Date.now() >= deadline) assert.fail(`Extension manager did not set enabled=${enabled}`);
      await delay(50);
    }
  } finally {
    await manager.close();
  }
}

async function withExtension(dir, profile, callback, enableId) {
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    timeout: 15000,
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`]
  });
  try {
    if (enableId) await setEnabled(context, enableId, true);
    context.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) console.warn(message.text());
    });
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker", { timeout: 15000 });
    const id = new URL(worker.url()).hostname;
    const page = await context.newPage();
    await page.goto(`chrome-extension://${id}/options.html`, { timeout: 15000 });
    const version = await page.evaluate(() => chrome.runtime.getManifest().version);
    console.log(`Checking installed OctoRU v${version}`);
    await callback({ id, page, version, context });
  } finally {
    await context.close();
  }
}

async function send(page, type, payload = {}) {
  const result = await page.evaluate((request) => new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Worker timed out answering ${request.type}`)), 7000);
    chrome.runtime.sendMessage(request).then(resolve, reject).finally(() => clearTimeout(timeout));
  }), { ...payload, type });
  assert.equal(result?.ok, true, `${type}: ${JSON.stringify(result)}`);
  return result;
}

async function main() {
  const initialVersion = JSON.parse(fs.readFileSync(path.join(baseline, "manifest.json"), "utf8")).version;
  const targetVersion = require("../../manifest.json").version;
  assert.ok(initialVersion === "2.1.8" || initialVersion.startsWith("3."), "Use v2.1.8 or a V3 checkout");
  const originalFiles = JSON.parse(fs.readFileSync(path.join(baseline, "release-files.json"), "utf8"));
  const before = originalFiles.map((file) => ({ file, bytes: fs.readFileSync(path.join(baseline, file)) }));
  const after = verifyReleaseZip();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "octoru-upgrade-"));
  const extension = path.join(dir, "extension");
  const profile = path.join(dir, "profile");
  let originalId;
  try {
    writeExtension(extension, before);
    await withExtension(extension, profile, async ({ id, page, version, context }) => {
      originalId = id;
      assert.equal(version, initialVersion);
      const initial = await send(page, "ghruGetSettings");
      await send(page, "ghruSaveSettings", {
        settings: { ...initial.settings, enabled: false, strictUiOnlyMode: false },
        customTranslations: custom
      });
      if (initialVersion === "2.1.8") {
        await send(page, "ghruReportUntranslated", {
          rows: [{ key: textKey, section: "settings", source: "text", url: "https://github.com/settings/profile", count: 3 }]
        });
        await send(page, "ghruReportCoverage", {
          translated: [{ key: "Save", section: "settings" }],
          untranslated: [{ key: textKey, section: "settings" }]
        });
      } else {
        // In V3 only content scripts can submit reports. Seed the persisted V3 data directly.
        await page.evaluate((key) => chrome.storage.local.set({
          ghru_untranslated_v2: [key],
          ghru_coverage_v1: { sections: { settings: { translated: ["Save"], untranslated: [key] } } }
        }), textKey);
      }
      await page.close();
      await setEnabled(context, id, false);
    });

    fs.rmSync(extension, { recursive: true, force: true, maxRetries: 5 });
    writeExtension(extension, after);
    await withExtension(extension, profile, async ({ id, page, version }) => {
      assert.equal(id, originalId);
      assert.equal(version, targetVersion);
      const { settings, customTranslations } = await send(page, "ghruGetSettings");
      assert.equal(settings.enabled, false);
      assert.equal(settings.strictUiOnlyMode, false);
      assert.deepEqual(customTranslations, custom);
      const { list } = await send(page, "ghruGetUntranslated");
      assert.ok(list.includes(textKey), "existing untranslated list remains available");
      const { coverage } = await send(page, "ghruGetCoverage");
      assert.equal(coverage.totals.translatedCount, 1);
      assert.equal(coverage.totals.untranslatedCount, 1);
    }, originalId);
    console.log("OK: upgrade", initialVersion, "->", targetVersion, "preserves extension ID, settings, dictionary, reports and coverage");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
