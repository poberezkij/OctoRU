#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const [, , baseline, candidate = path.join(__dirname, "..")] = process.argv;
const requestsPerBatch = 30;
const batches = 3;
if (!baseline) throw new Error("Usage: node scripts/benchmark-background.js <baseline-extension> [candidate-extension]");

function stageExtension(source, destination) {
  const files = JSON.parse(fs.readFileSync(path.join(source, "release-files.json"), "utf8"));
  for (const file of files) {
    const output = path.resolve(destination, file);
    if (!output.startsWith(destination + path.sep)) throw new Error(`Invalid runtime file: ${file}`);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.copyFileSync(path.join(source, file), output);
  }
  fs.writeFileSync(path.join(destination, "benchmark.html"), "<!doctype html><title>OctoRU benchmark</title>");
}

async function sample(source) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "octoru-background-perf-"));
  const extension = path.join(temp, "extension");
  const profile = path.join(temp, "profile");
  let context;
  try {
    stageExtension(source, extension);
    context = await chromium.launchPersistentContext(profile, {
      channel: "chromium",
      headless: true,
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
    });
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker", { timeout: 15000 });
    const page = await context.newPage();
    await page.goto(new URL("/benchmark.html", worker.url()).href);
    const warmup = await page.evaluate(() => chrome.runtime.sendMessage({ type: "ghruGetSettings" }));
    if (!warmup?.ok) throw new Error("Background worker did not return settings");

    await worker.evaluate(() => {
      const fetchAsset = globalThis.fetch;
      globalThis.octoruBenchmarkFetches = 0;
      globalThis.fetch = (...args) => {
        globalThis.octoruBenchmarkFetches += 1;
        return fetchAsset(...args);
      };
    });
    const batchMs = [];
    for (let index = 0; index < batches; index += 1) {
      batchMs.push(await page.evaluate(async (requests) => {
        const start = performance.now();
        for (let i = 0; i < requests; i += 1) {
          const result = await chrome.runtime.sendMessage({ type: "ghruGetSettings" });
          if (!result?.ok) throw new Error("Background worker did not return settings");
        }
        return Math.round(performance.now() - start);
      }, requestsPerBatch));
    }
    return {
      batchMs,
      medianMs: [...batchMs].sort((a, b) => a - b)[Math.floor(batchMs.length / 2)],
      fetches: await worker.evaluate(() => globalThis.octoruBenchmarkFetches)
    };
  } finally {
    if (context) await context.close();
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function main() {
  const before = await sample(path.resolve(baseline));
  const after = await sample(path.resolve(candidate));
  console.log(JSON.stringify({ requestsPerBatch, batches, before, after }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
