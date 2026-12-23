#!/usr/bin/env node
"use strict";

const paths = require("./lib/dictionary-paths");

const fs = require("node:fs");
const path = require("node:path");
const { readJson } = require("./lib/release-assets");
const { findSectionDuplicates } = require("./lib/translation-audit");

const dir = path.join(__dirname, "..", paths.sections);
const files = fs.readdirSync(dir).filter((name) => name.endsWith(".json")).sort((a, b) => a.localeCompare(b));
const sources = new Map();
const withinFileDuplicates = [];
const sections = files.map((file) => {
  const filename = path.join(dir, file);
  const raw = fs.readFileSync(filename, "utf8");
  const dict = readJson(filename);
  withinFileDuplicates.push(...findSectionDuplicates(raw).map((duplicate) => ({ file, ...duplicate })));
  let count = 0;
  for (const [source, translation] of Object.entries(dict)) {
    const key = source.trim();
    if (!key || typeof translation !== "string" || !translation.trim()) continue;
    count++;
    if (!sources.has(key)) sources.set(key, []);
    sources.get(key).push({ file, translation: translation.trim() });
  }
  return { file, entries: count };
});

const repeated = [];
for (const [key, definitions] of sources) {
  if (definitions.length < 2) continue;
  const fileOrder = definitions.map((entry) => entry.file);
  repeated.push({
    key, fileOrder, winner: fileOrder.at(-1),
    conflict: new Set(definitions.map((entry) => entry.translation)).size > 1
  });
}
const groups = new Map();
for (const key of sources.keys()) {
  const folded = key.toLowerCase();
  if (!groups.has(folded)) groups.set(folded, []);
  groups.get(folded).push(key);
}
const caseVariants = [...groups.values()].filter((keys) => keys.length > 1);
const sourceEntries = sections.reduce((sum, { entries }) => sum + entries, 0);

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ sections, keys: sources.size, sourceEntries, repeated, withinFileDuplicates, caseVariants }, null, 2));
} else {
  for (const { file, entries } of sections) console.log(`${file}: ${entries}`);
  console.log(`Source entries: ${sourceEntries}; unique keys: ${sources.size}; repetitions between sections: ${repeated.length}; duplicates within a section: ${withinFileDuplicates.length}; different translations: ${repeated.filter(({ conflict }) => conflict).length}; case-variant groups: ${caseVariants.length}.`);
}
