"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { auditTranslations, findSectionDuplicates } = require("../scripts/lib/translation-audit");

test("protects placeholder types, counts, and order, including GitHub identifiers", () => {
  const { stats, review } = auditTranslations({
    "[issues] {N} of {N} issues": "{N} задач",
    "[pr] {N} in {YEAR}": "{YEAR} — {N}",
    "Notify @USERNAME via GITHUB_TOKEN": "Уведомить @USERNAME через GITHUB_TOKEN",
    "{USERNAME}, Owner (USERNAME)": "{USERNAME}, владелец (USERNAME)"
  });
  assert.equal(stats.placeholderMismatch, 2);
  assert.deepEqual(review.filter((entry) => entry.flags.includes("placeholderMismatch")).map(({ key }) => key),
    ["[issues] {N} of {N} issues", "[pr] {N} in {YEAR}"]);
});

test("reports editorial candidates without treating unchanged brands as missing translations", () => {
  const { stats, review } = auditTranslations({
    "GitHub Actions": "GitHub Actions",
    "Replace": "Replace",
    "broken": "Замен\uFFFDно",
    "timeout": "Время  ожидания??",
    "list workflows": "Показать воркфлоу",
    "new branch": "Новый филиал"
  }, { "GitHub Actions": "GitHub Actions" });
  assert.equal(stats.invalidEncoding, 1);
  assert.equal(stats.extraWhitespace, 1);
  assert.equal(stats.repeatedPunctuation, 1);
  assert.equal(stats.legacyTerminology, 1);
  assert.equal(stats.sameAsSourceNeedsReview, 1);
  assert.equal(stats.literalCalque, 1);
  assert.equal(stats.reviewCandidates, 5);
  assert.ok(!review.some(({ key }) => key === "GitHub Actions"));
});

test("finds repeated section keys before JSON parsing discards them", () => {
  const raw = '{\n  "Open": "Открыть",\n  " \u004Fpen ": "Открытые",\n  "open": "открыть"\n}';
  assert.deepEqual(findSectionDuplicates(raw), [{ key: "Open", line: 3 }]);
});

test("keeps GitHub filters intact when stripping context prefixes", () => {
  const { stats } = auditTranslations({
    "reason:mention": "reason:mention",
    "pr:README": "README"
  }, { "reason:mention": "reason:mention" });
  assert.equal(stats.sameAsSourceRaw, 2);
  assert.equal(stats.sameAsSourceNeedsReview, 1);
});
