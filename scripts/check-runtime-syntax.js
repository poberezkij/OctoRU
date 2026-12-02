#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const { posix } = require("node:path");
const { spawnSync } = require("node:child_process");
const { resolveAsset, validateReleaseAssets } = require("./lib/release-assets");

const { files, manifest, root } = validateReleaseAssets(process.cwd());
const moduleFiles = new Set([manifest.background.type === "module" && manifest.background.service_worker]);
for (const file of files.filter((file) => file.endsWith(".html"))) {
  const html = fs.readFileSync(resolveAsset(root, file), "utf8");
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    if (src && /\btype=["']module["']/i.test(tag)) {
      moduleFiles.add(src.startsWith("/") ? src.slice(1) : posix.join(posix.dirname(file), src));
    }
  }
}

const scripts = files.filter((file) => /\.m?js$/.test(file));
for (const file of scripts) {
  const mode = file.endsWith(".mjs") || moduleFiles.has(file) ? "module" : "commonjs";
  const result = spawnSync(process.execPath, [`--input-type=${mode}`, "--check"], {
    input: fs.readFileSync(resolveAsset(root, file)),
    encoding: "utf8"
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error(`ERROR: ${file}\n${result.stderr}`);
    process.exit(1);
  }
}
console.log(`OK: runtime syntax valid (${scripts.length} scripts)`);
