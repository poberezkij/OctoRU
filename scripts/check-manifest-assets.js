#!/usr/bin/env node
"use strict";

const { validateReleaseAssets } = require("./lib/release-assets");

try {
  const { files } = validateReleaseAssets(process.cwd());
  console.log(`OK: distribution assets match release allowlist (${files.length} files)`);
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
