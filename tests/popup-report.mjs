#!/usr/bin/env node
"use strict";

import { buildUntranslatedIssue } from "../src/ui/issue-report.mjs";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

assert(buildUntranslatedIssue("   ", "https://github.com/", "browser") === null,
  "An empty selection must not create an issue");

const issue = buildUntranslatedIssue(
  "  Getting started  ",
  "https://github.com/dashboard",
  "Test Browser"
);

assert(issue, "A selected UI string must create an issue payload");
assert(issue.issueTitle === "Непереведённый текст: Getting started", "The title must use trimmed text");
assert(issue.issueBody.split("\n\n")[1] === "Страница:\nhttps://github.com/dashboard", "The issue must contain the page URL");
assert(issue.issueBody.includes("Test Browser"), "The issue must contain the browser identifier");
assert(!issue.issueBody.includes("<вставьте текст>"), "The issue must never contain a placeholder");
assert(!issue.issueBody.includes("Профиль:"), "The issue must not claim the maintainer is the reporter");

const parsedUrl = new URL(issue.issueUrl);
assert(parsedUrl.origin === "https://github.com", "The report must open GitHub");
assert(parsedUrl.pathname === "/poberezkij/OctoRU/issues/new", "The report must target OctoRU issues");
assert(parsedUrl.searchParams.get("title") === issue.issueTitle, "The issue URL must contain the title");
assert(parsedUrl.searchParams.get("body") === issue.issueBody, "The issue URL must contain the body");

const gist = buildUntranslatedIssue("Settings", "https://gist.github.com/owner/example?view=all#file", "browser");
assert(gist.reportText.split("\n").at(-1) === "https://gist.github.com/owner/example", "Reports must omit URL query and fragment");
const external = buildUntranslatedIssue("Settings", "https://example.invalid/private", "browser");
assert(external.reportText.split("\n").at(-1) === "https://github.com/", "Reports must omit unsupported source URLs");
const long = buildUntranslatedIssue("😀".repeat(900), "https://github.com/", "browser");
assert(Array.from(long.issueTitle.split(": ")[1]).length === 60, "Titles must cap complete characters");
assert(Array.from(long.reportText.split("\n")[1]).length === 480, "Reports must cap the selected text");

console.log("Popup report tests passed: 14");
