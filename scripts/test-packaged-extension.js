#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { verifyReleaseZip } = require("./test-release-zip");

const entries = verifyReleaseZip();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "octoru-package-"));
try {
  for (const { file, bytes } of entries) {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
  }
  const cwd = path.resolve(__dirname, "..");
  const env = { ...process.env, OCTORU_EXTENSION_DIR: dir, CI: "true" };
  for (const script of ["scripts/e2e-extension-smoke.js", "tests/e2e/extension-ui.js"]) {
    execFileSync(process.execPath, [script], { cwd, env, stdio: "inherit" });
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
