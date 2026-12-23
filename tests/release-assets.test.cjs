"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { validateReleaseAssets } = require("../scripts/lib/release-assets");
const { writeReleaseArchive } = require("../scripts/lib/release-archive");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "octoru-release-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const write = (file, source) => {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, typeof source === "string" ? source : JSON.stringify(source));
  };
  const manifest = {
    manifest_version: 3, version: "1.0.0",
    background: { service_worker: "worker.js", type: "module" },
    action: { default_popup: "popup.html" }
  };
  const files = ["manifest.json", "dictionary/generated/dict-version.json", "dictionary/generated/bundled-dictionary.json", "LICENSE", "NOTICE.md", "worker.js",
    "src/worker.mjs", "popup.html", "src/design.css", "src/icons/logo.png", "src/ui.mjs"];
  write("manifest.json", manifest);
  write("dictionary/generated/dict-version.json", {});
  write("dictionary/generated/bundled-dictionary.json", {});
  write("LICENSE", "Test license");
  write("NOTICE.md", "Test attribution");
  write("package.json", { version: manifest.version });
  write("release-files.json", files);
  write("worker.js", 'import {\n  handler\n} from "./src/worker.mjs";');
  write("src/worker.mjs", "export const handler = null;");
  write("popup.html", '<link rel="stylesheet" href="src/design.css"><script type="module" src="/src/ui.mjs"></script>');
  write("src/design.css", '.brand { background-image: url("./icons/logo.png"); }');
  write("src/icons/logo.png", "fixture bytes");
  write("src/ui.mjs", "");
  return { root, files, write };
}

test("traces nested runtime assets and creates identical ZIPs for reordered allowlists", (t) => {
  const { root, files, write } = fixture(t);
  assert.deepEqual(validateReleaseAssets(root).files, [...files].sort());
  const { filename } = writeReleaseArchive(root);
  const before = fs.readFileSync(filename);
  write("release-files.json", [...files].reverse());
  writeReleaseArchive(root);
  assert.ok(before.equals(fs.readFileSync(filename)));
});

test("requires the complete runtime graph and excludes undeclared files", (t) => {
  const { root, files, write } = fixture(t);
  write("release-files.json", files.filter((file) => file !== "src/icons/logo.png"));
  assert.throws(() => validateReleaseAssets(root), /assets missing .*src\/icons\/logo\.png/);
  write("scratch.json", {});
  write("release-files.json", [...files, "scratch.json"]);
  assert.throws(() => validateReleaseAssets(root), /Unused assets .*scratch\.json/);
});

test("rejects remote runtime script, stylesheet and module references", (t) => {
  const { root, write } = fixture(t);
  write("src/ui.mjs", 'import "https://example.invalid/ui.mjs";');
  assert.throws(() => validateReleaseAssets(root), /Remote runtime asset in src\/ui\.mjs/);
});
