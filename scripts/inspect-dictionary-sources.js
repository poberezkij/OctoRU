#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { readJson } = require("./lib/release-assets");

const dir = path.join(__dirname, "..", "dict-sections");
const files = fs.readdirSync(dir).filter((name) => name.endsWith(".json")).sort((a, b) => a.localeCompare(b));
const sources = new Map();
const sections = files.map((file) => {
  const dict = readJson(path.join(dir, file));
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

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ sections, keys: sources.size, repeated, caseVariants }, null, 2));
} else {
  for (const { file, entries } of sections) console.log(`${file}: ${entries}`);
  console.log(`Total keys: ${sources.size}. Repeated keys: ${repeated.length}; different translations: ${repeated.filter(({ conflict }) => conflict).length}; case-variant groups: ${caseVariants.length}.`);
}
