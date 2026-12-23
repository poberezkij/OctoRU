"use strict";

const paths = require("./dictionary-paths");

const fs = require("node:fs");
const path = require("node:path");
const DISTRIBUTION_DOCS = ["LICENSE", "NOTICE.md"];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
}

function assertAssetPath(file) {
  if (typeof file !== "string" || !/^[\w.-]+(?:\/[\w.-]+)*$/.test(file) ||
      file.split("/").some((part) => part === "." || part === "..")) {
    throw new Error(`Invalid extension asset path: ${JSON.stringify(file)}`);
  }
  return file;
}

function resolveAsset(root, file) {
  const target = path.join(root, assertAssetPath(file));
  if (!fs.statSync(target).isFile() || fs.realpathSync(target) !== target) {
    throw new Error(`Expected a regular extension asset: ${file}`);
  }
  return target;
}

function readReleaseFiles(root) {
  const files = readJson(path.join(root, "release-files.json"));
  if (!Array.isArray(files) || files.length === 0) throw new Error("Release allowlist is empty or invalid");
  files.forEach(assertAssetPath);
  if (new Set(files.map((file) => file.toLowerCase())).size !== files.length) {
    throw new Error("Release allowlist contains duplicate paths");
  }
  return [...files].sort();
}

function localReference(from, ref) {
  if (!ref || ref.startsWith("#") || ref.startsWith("data:")) return null;
  if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(ref)) {
    throw new Error(`Remote runtime asset in ${from}: ${ref}`);
  }
  const file = ref.split(/[?#]/, 1)[0];
  return assertAssetPath(file.startsWith("/")
    ? file.replace(/^\//, "")
    : path.posix.join(path.posix.dirname(from), file));
}

function discoverRuntimeFiles(root, manifest) {
  if (manifest.manifest_version !== 3) throw new Error("Expected manifest_version=3");
  const pending = [
    "manifest.json", paths.dictionary, paths.metadata,
    ...Object.values(manifest.icons || {}),
    ...Object.values(manifest.action?.default_icon || {}),
    manifest.background?.service_worker, manifest.action?.default_popup, manifest.options_page,
    ...(manifest.content_scripts || []).flatMap(({ js = [], css = [] }) => [...js, ...css])
  ].filter(Boolean);
  const visited = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (visited.has(file)) continue;
    const absolute = resolveAsset(root, file);
    visited.add(file);
    if (!/\.(?:html|css|m?js)$/i.test(file)) continue;
    const source = fs.readFileSync(absolute, "utf8");
    let refs = [];
    if (file.endsWith(".html")) {
      refs = [...source.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)];
    } else if (file.endsWith(".css")) {
      refs = [...source.matchAll(/url\(\s*["']?([^"'()\s]+)["']?\s*\)|@import\s+["']([^"']+)["']/gi)];
    } else {
      refs = [...source.matchAll(/^\s*(?:import\s+(?:[^"'();]+?\s+from\s+)?|export\s+(?:\*|\{[^}]*\})\s+from\s+)["']([^"']+)["']/gm)];
    }
    for (const match of refs) {
      const ref = localReference(file, match[1] ?? match[2]);
      if (ref) pending.push(ref);
    }
  }
  return visited;
}

function validateReleaseAssets(root) {
  root = fs.realpathSync(root);
  const manifest = readJson(path.join(root, "manifest.json"));
  const files = readReleaseFiles(root);
  const required = discoverRuntimeFiles(root, manifest);
  for (const file of DISTRIBUTION_DOCS) {
    resolveAsset(root, file);
    required.add(file);
  }
  const missing = [...required].filter((file) => !files.includes(file));
  const extra = files.filter((file) => !required.has(file));
  if (missing.length) throw new Error(`Distribution assets missing from release-files.json: ${missing.join(", ")}`);
  if (extra.length) throw new Error(`Unused assets in release-files.json: ${extra.join(", ")}`);
  return { files, manifest, root };
}

module.exports = { readJson, resolveAsset, validateReleaseAssets };
