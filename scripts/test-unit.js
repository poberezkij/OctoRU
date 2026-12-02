#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..", "tests");
const unitFiles = fs.readdirSync(root).filter((file) => /\.test\.[cm]?js$/.test(file))
  .sort().map((file) => path.join(root, file));
if (!unitFiles.length) throw new Error("No unit tests found");
const result = spawnSync(process.execPath, ["--test", ...unitFiles], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
