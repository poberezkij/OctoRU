#!/usr/bin/env node
"use strict";

const paths = require("./lib/dictionary-paths");

const fs = require("node:fs");
const { readJson } = require("./lib/release-assets");
const { auditTranslations } = require("./lib/translation-audit");

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const [dictPath = paths.dictionary, outPath = "translation-audit-report.json",
  whitelistPath = paths.whitelist] = args.filter((arg) => !arg.startsWith("--"));

function main() {
  const dictionary = readJson(dictPath);
  const whitelist = fs.existsSync(whitelistPath) ? readJson(whitelistPath) : {};
  if (!dictionary || typeof dictionary !== "object" || Array.isArray(dictionary)) {
    throw new Error("Dictionary must be a JSON object");
  }
  const result = auditTranslations(dictionary, whitelist);
  if (!checkOnly) {
    fs.writeFileSync(outPath, JSON.stringify({
      generatedAt: new Date().toISOString(), source: dictPath, whitelistPath, ...result
    }, null, 2) + "\n", "utf8");
    console.log(`AUDIT_REPORT: ${outPath}`);
  }
  for (const [key, value] of Object.entries(result.stats)) console.log(`${key}: ${value}`);
  if (checkOnly) {
    const broken = result.review.filter(({ flags }) => flags.some((flag) =>
      flag === "invalidEncoding" || flag === "placeholderMismatch"));
    if (broken.length) {
      const keys = broken.slice(0, 15).map(({ key, flags }) => `${key} [${flags.join(", ")}]`);
      throw new Error(`Translation template or encoding issues (${broken.length}):\n${keys.join("\n")}`);
    }
  }
}

try {
  main();
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
