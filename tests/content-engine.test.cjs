"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
require("../src/content/engine.js");

test("translation lookup applies route, dictionary, dynamic and template precedence", () => {
  let section = "issues";
  const engine = globalThis.OctoRUContent.createTranslationEngine({
    defaults: { "Save": "Сохранить", "[issues] Save": "Сохранить задачу", "{N} changes": "{N} изменений" },
    glossary: { "Save": "Сохранить изменения" },
    dynamicRules: (key) => key === "2 changes" ? "Два изменения" : null,
    detectCoverageSection: () => section
  });
  engine.configure({ customTranslations: { "Save": "Записать" } });
  assert.equal(engine.analyzeText("  SAVE! ").translation, "  Сохранить задачу! ");
  section = "settings";
  assert.equal(engine.analyzeText("  SAVE! ").translation, "  Записать! ");
  assert.equal(engine.analyzeText("2 changes").translation, "Два изменения");
  assert.equal(engine.analyzeText("5 changes.").translation, "5 изменений.");
  assert.equal(engine.analyzeText("Unknown UI label").translation, null);

  engine.configure({ customTranslations: { "Unknown UI label": "Новая подпись" }, glossaryMode: true });
  assert.equal(engine.analyzeText("Unknown UI label").translation, "Новая подпись");
  assert.equal(engine.analyzeText("Save").translation, "Сохранить изменения");
});

test("normalization keeps technical tokens opaque and restores punctuation", () => {
  const engine = globalThis.OctoRUContent.createTranslationEngine({
    defaults: {
      "You don't need to wait": "Можно продолжать",
      "git clone": "Команда",
      "alice/repo": "Репозиторий",
      "https://example.com": "Ссылка"
    },
    detectCoverageSection: () => "other"
  });
  engine.configure({});
  assert.equal(engine.analyzeText("You don’t  need to wait…").translation, "Можно продолжать…");
  assert.equal(engine.analyzeText("You don't\nneed to wait…").translation, "Можно продолжать…");
  assert.equal(engine.analyzeText("git clone").translation, null);
  assert.equal(engine.analyzeText("alice/repo").translation, null);
  assert.equal(engine.analyzeText("https://example.com").translation, null);
});
