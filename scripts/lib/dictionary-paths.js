"use strict";

// Paths relative to the project root. Only the generated files ship with the extension.
const sections = "dictionary/sections";
const generated = "dictionary/generated";

module.exports = {
  sections,
  whitelist: sections + "/16-brand-tech-terms.json",
  importTarget: sections + "/13-repo-issues-pr.json",
  changelog: "dictionary/CHANGELOG.md",
  dictionary: generated + "/bundled-dictionary.json",
  metadata: generated + "/dict-version.json",
  bootstrap: generated + "/default-translations.js",
  coverage: "dictionary/baselines/coverage.json"
};
