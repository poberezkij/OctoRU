"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const manifest = require("../manifest.json");
const paths = require("../scripts/lib/dictionary-paths");

// Execute the real scripts in their declared order, stopping before the browser emits DOMContentLoaded.
function loadContent() {
  let ready;
  const context = vm.createContext({
    location: { hostname: "github.com", pathname: "/" },
    document: {
      readyState: "loading",
      addEventListener(event, handler) {
        if (event === "DOMContentLoaded") ready = handler;
      }
    }
  });
  context.window = context;
  for (const file of manifest.content_scripts[0].js) {
    const source = fs.readFileSync(path.resolve(__dirname, "..", file), "utf8");
    vm.runInContext(source, context, { filename: file });
  }
  assert.equal(typeof ready, "function");
  return context.OctoRUContent;
}

test("manifest loads the translation pipeline in dependency order", () => {
  const api = loadContent();
  assert.equal(typeof api.localizers.localizePullListUi, "function");
  const { getActiveStrictUiSelectors: query } = api.selectors;
  const home = { hostname: "github.com", pathname: "/" };
  const initial = query(home);
  assert.doesNotMatch(initial, /\.gist-banner/);
  assert.match(query({ ...home, hostname: "gist.github.com" }), /\.gist-banner/);
  assert.notEqual(query({ ...home, pathname: "/org/project/issues" }), initial);
  assert.equal(query(home), initial);
});

test("dictionary build paths match both extension entry points", async () => {
  const worker = await import("../src/background/constants.mjs");
  assert.equal(worker.BUNDLED_DICT_FILE, paths.dictionary);
  assert.equal(worker.BUNDLED_DICT_META_FILE, paths.metadata);
  assert.ok(manifest.content_scripts[0].js.includes(paths.bootstrap));
});
