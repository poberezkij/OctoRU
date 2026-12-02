#!/usr/bin/env node
"use strict";

const path = require("node:path");
const { writeReleaseArchive } = require("./lib/release-archive");

try {
  const { filename, size } = writeReleaseArchive(process.cwd());
  console.log(`OK: release archive created at ${path.relative(process.cwd(), filename)} (${size} bytes)`);
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
