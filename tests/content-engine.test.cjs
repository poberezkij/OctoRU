"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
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

test("settings paragraphs translate only when every sentence is recognized", () => {
  let section = "settings";
  const engine = globalThis.OctoRUContent.createTranslationEngine({
    defaults: {
      "[settings] Choose a policy": "Выберите политику",
      "[settings] Apply it now!": "Примените её сейчас!",
      "Save changes": "Сохраните изменения"
    },
    detectCoverageSection: () => section
  });
  engine.configure({});
  assert.equal(engine.analyzeText("  Choose a policy. Apply it now! Save changes.  ").translation,
    "  Выберите политику. Примените её сейчас! Сохраните изменения.  ");
  assert.equal(engine.analyzeText("Choose a policy. Add your own explanation.").translation, null);
  section = "repo_home";
  assert.equal(engine.analyzeText("Choose a policy. Apply it now! Save changes.").translation, null);
});

test("full punctuation keys take priority and stem translations do not repeat the original suffix", () => {
  let section = "issues";
  const engine = globalThis.OctoRUContent.createTranslationEngine({
    defaults: {
      "Save changes": "Сохранить изменения.",
      "Save changes?": "Сохранить эти изменения?",
      "[issues] Save changes?": "Сохранить изменения задачи?",
      "Retry": "Повторить…",
      "https://example.com?": "Не должно переводиться"
    },
    detectCoverageSection: () => section
  });
  engine.configure({});
  assert.equal(engine.analyzeText("  SAVE CHANGES? ").translation, "  Сохранить изменения задачи? ");
  section = "settings";
  assert.equal(engine.analyzeText("Save changes?").translation, "Сохранить эти изменения?");
  assert.equal(engine.analyzeText("Save changes.").translation, "Сохранить изменения.");
  assert.equal(engine.analyzeText("Save changes!").translation, "Сохранить изменения!");
  assert.equal(engine.analyzeText("Retry…").translation, "Повторить…");
  assert.equal(engine.analyzeText("https://example.com?").translation, null);
});

test("template matching distinguishes display counts from years and preserves identifiers", () => {
  const engine = globalThis.OctoRUContent.createTranslationEngine({
    defaults: {
      "Page {N}": "Страница {N}",
      "Updated in {YEAR}": "Обновлено в {YEAR} году",
      "{USERNAME}, Owner (USERNAME)": "{USERNAME}, владелец (USERNAME)",
      "Review requested from @USERNAME": "Запрошена проверка у @USERNAME",
      "Slot {N}": "Место {N} из {N}"
    },
    detectCoverageSection: () => "other"
  });
  engine.configure({});
  assert.equal(engine.analyzeText("Page 2026").translation, "Страница 2026");
  assert.equal(engine.analyzeText("Updated in 2026").translation, "Обновлено в 2026 году");
  assert.equal(engine.analyzeText("team-2026, Owner (Ada-91)").translation, "team-2026, владелец (Ada-91)");
  assert.equal(engine.analyzeText("Review requested from @qa-2026").translation, "Запрошена проверка у @qa-2026");
  assert.equal(engine.analyzeText("Slot 5").translation, null);
});

test("new grammatical counters preserve distinct user and route templates", () => {
  const sandbox = { window: {} };
  const rules = path.resolve(__dirname, "../src/content/dynamic-rules.js");
  vm.runInNewContext(fs.readFileSync(rules, "utf8"), sandbox, { filename: rules });
  const engine = globalThis.OctoRUContent.createTranslationEngine({
    defaults: { "{N} Commits": "{N} коммитов", "{N} tags": "{N} тегов", "{N} labels": "{N} меток" },
    dynamicRules: sandbox.window.ghruApplyDynamicRules,
    detectCoverageSection: () => "repo_home"
  });
  engine.configure({});
  assert.equal(engine.analyzeText("21 Commits").translation, "21 коммит");
  assert.equal(engine.analyzeText("22 Tags").translation, "22 тега");
  assert.equal(engine.analyzeText("1 Labels").translation, "1 метка");
  engine.configure({ customTranslations: {
    "21 Commits": "Пользовательский текст",
    "{N} Commits": "Всего коммитов: {N}",
    "[repo_home] {N} tags": "Количество меток Git: {N}"
  } });
  assert.equal(engine.analyzeText("21 Commits").translation, "Пользовательский текст");
  assert.equal(engine.analyzeText("22 Commits").translation, "Всего коммитов: 22");
  assert.equal(engine.analyzeText("2026 Commits").translation, "Всего коммитов: 2026");
  assert.equal(engine.analyzeText("22 Tags").translation, "Количество меток Git: 22");
});

test("star tooltips accept a repository name ending like a filename", () => {
  const sandbox = { window: {} };
  const rules = path.resolve(__dirname, "../src/content/dynamic-rules.js");
  vm.runInNewContext(fs.readFileSync(rules, "utf8"), sandbox, { filename: rules });
  const engine = globalThis.OctoRUContent.createTranslationEngine({
    defaults: { "docs/Example File.js": "Не должно переводиться" },
    dynamicRules: sandbox.window.ghruApplyDynamicRules,
    detectCoverageSection: () => "repo_home"
  });
  engine.configure({});
  assert.equal(engine.analyzeText("Unstar My-Org/Project.js").translation, "Убрать звезду у My-Org/Project.js");
  assert.equal(engine.analyzeText("My-Org/Project.js").translation, null);
  assert.equal(engine.analyzeText("docs/Example File.js").translation, null);
});
