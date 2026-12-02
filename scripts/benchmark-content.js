#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const [, , baselinePath, candidatePath = path.join(__dirname, ".."), trialsRaw = "7", rowsRaw = "1000"] = process.argv;
const trials = Number(trialsRaw);
const rows = Number(rowsRaw);
if (!baselinePath || !Number.isSafeInteger(trials) || trials < 1 || !Number.isSafeInteger(rows) || rows < 1) {
  throw new Error("Usage: node scripts/benchmark-content.js <baseline-extension> [candidate-extension] [trials] [rows]");
}

const url = "https://github.com/benchmark/fixture";
const expected = "Сохранить";
const fixture = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>OctoRU benchmark</title></head>
<body><main>
  <nav id="initial">
    ${Array.from({ length: rows }, () => '<button class="Button" title="Save">Save</button>').join("\n")}
  </nav>
  <article class="markdown-body">
    ${Array.from({ length: rows }, () => "<p><code>Save</code></p>").join("\n")}
  </article>
  <nav id="dynamic"></nav>
</main></body></html>`;

async function sample(extensionPath) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "octoru-content-perf-"));
  let context;
  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      channel: "chromium",
      headless: true,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
    });
    const page = await context.newPage();
    await page.route(url, (route) => route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fixture }));
    await page.addInitScript(({ expected }) => {
      const measurements = { longTasks: [] };
      window.fixtureMeasurements = measurements;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) measurements.longTasks.push({
          startTime: entry.startTime,
          duration: entry.duration
        });
      }).observe({ type: "longtask", buffered: true });
      const observer = new MutationObserver(() => {
        if (!measurements.initialStop && document.querySelector("#initial button:last-child")?.textContent === expected) {
          measurements.initialStop = performance.now();
        }
        if (!measurements.dynamicStop && document.querySelector("#dynamic button:last-child")?.textContent === expected) {
          measurements.dynamicStop = performance.now();
          observer.disconnect();
        }
      });
      observer.observe(document, { childList: true, characterData: true, subtree: true });
    }, { expected });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    function metrics() {
      return cdp.send("Performance.getMetrics").then(({ metrics }) =>
        Object.fromEntries(metrics.map(({ name, value }) => [name, value])));
    }

    const verify = (selector) => page.locator(selector).evaluateAll((buttons, value) => {
      if (!buttons.length || buttons.some((button) => button.textContent !== value || button.title !== value)) {
        throw new Error("Benchmark translation did not reach all buttons");
      }
    }, expected);

    await page.goto(url, { waitUntil: "domcontentloaded" });
    await (await page.waitForFunction(() => Boolean(window.fixtureMeasurements.initialStop))).dispose();
    await verify("#initial button");
    await cdp.send("HeapProfiler.collectGarbage");
    const before = await metrics();

    await page.evaluate((count) => {
      const fragment = document.createDocumentFragment();
      for (let index = 0; index < count; index += 1) {
        const button = document.createElement("button");
        button.className = "Button";
        button.title = "Save";
        button.textContent = "Save";
        fragment.append(button);
      }
      window.fixtureMeasurements.dynamicStart = performance.now();
      document.querySelector("#dynamic").append(fragment);
    }, rows);
    await (await page.waitForFunction(() => Boolean(window.fixtureMeasurements.dynamicStop))).dispose();
    await verify("#dynamic button");
    if (await page.locator(".markdown-body code").first().textContent() !== "Save") {
      throw new Error("Benchmark protected fixture was translated");
    }
    await cdp.send("HeapProfiler.collectGarbage");
    const after = await metrics();
    const observed = await page.evaluate(() => window.fixtureMeasurements);
    return {
      initialMs: observed.initialStop,
      mutationMs: observed.dynamicStop - observed.dynamicStart,
      mutationScriptMs: (after.ScriptDuration - before.ScriptDuration) * 1000,
      mutationTaskMs: (after.TaskDuration - before.TaskDuration) * 1000,
      heapAfterKiB: after.JSHeapUsedSize / 1024,
      domNodes: after.Nodes,
      initialLongTasks: observed.longTasks.filter((entry) => entry.startTime < observed.initialStop).length,
      mutationLongTasks: observed.longTasks.filter((entry) =>
        entry.startTime + entry.duration > observed.dynamicStart && entry.startTime < observed.dynamicStop).length
    };
  } finally {
    if (context) await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

function summarize(samples) {
  return Object.fromEntries(Object.keys(samples[0]).map((key) => {
    const values = samples.map((row) => row[key]).sort((a, b) => a - b);
    const mid = Math.floor(values.length / 2);
    const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    return [key, { median: +median.toFixed(2), min: +values[0].toFixed(2), max: +values.at(-1).toFixed(2) }];
  }));
}

async function run() {
  const paths = [baselinePath, candidatePath].map((value) => path.resolve(value));
  const samples = [[], []];
  for (let index = 0; index <= trials; index += 1) {
    for (const variant of index % 2 ? [1, 0] : [0, 1]) {
      const measurement = await sample(paths[variant]);
      if (index > 0) samples[variant].push(measurement);
    }
  }
  console.log(JSON.stringify({
    environment: {
      platform: os.platform(), arch: os.arch(), node: process.version,
      playwright: require("playwright/package.json").version
    },
    trials, rowsPerPhase: rows, protectedRows: rows,
    baseline: summarize(samples[0]), candidate: summarize(samples[1])
  }, null, 2));
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
