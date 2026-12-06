#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { crc32, getReleaseEntries, writeReleaseArchive } = require("./lib/release-archive");

function verifyEntries(archive, expected) {
  const end = archive.length - 22;
  assert.equal(archive.readUInt32LE(end), 0x06054b50, "ZIP end record");
  assert.equal(archive.readUInt16LE(end + 10), expected.length, "ZIP entry count");
  const centralStart = archive.readUInt32LE(end + 16);
  assert.equal(centralStart + archive.readUInt32LE(end + 12), end, "ZIP central directory size");
  let central = centralStart;
  let local = 0;
  const entries = expected.map(({ file, bytes }) => {
    assert.equal(archive.readUInt32LE(central), 0x02014b50);
    const nameLength = archive.readUInt16LE(central + 28);
    const name = archive.toString("utf8", central + 46, central + 46 + nameLength);
    assert.equal(name, file);
    assert.equal(archive.readUInt16LE(central + 10), 0, `ZIP storage method for ${file}`);
    assert.equal(archive.readUInt32LE(central + 16), crc32(bytes), `ZIP checksum for ${file}`);
    assert.equal(archive.readUInt32LE(central + 20), bytes.length, `ZIP entry size for ${file}`);
    assert.equal(archive.readUInt32LE(central + 24), bytes.length);
    assert.equal(archive.readUInt32LE(central + 42), local);
    assert.equal(archive.readUInt32LE(local), 0x04034b50);
    assert.deepEqual(archive.subarray(local + 4, local + 28), archive.subarray(central + 6, central + 30));
    assert.equal(archive.readUInt16LE(local + 28), 0, "ZIP local extra field");
    assert.equal(archive.toString("utf8", local + 30, local + 30 + nameLength), file);
    const start = local + 30 + nameLength;
    const data = archive.subarray(start, start + bytes.length);
    assert.ok(data.equals(bytes), `ZIP bytes match ${file}`);
    local = start + bytes.length;
    central += 46 + nameLength + archive.readUInt16LE(central + 30) + archive.readUInt16LE(central + 32);
    return { file, bytes: data };
  });
  assert.equal(central, end);
  assert.equal(local, centralStart);
  return entries;
}

function verifyReleaseZip() {
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
  const root = path.resolve(__dirname, "..");
  const { entries } = getReleaseEntries(root);
  const { filename } = writeReleaseArchive(root);
  const first = fs.readFileSync(filename);
  writeReleaseArchive(root);
  assert.ok(first.equals(fs.readFileSync(filename)), "release build is deterministic");
  const verified = verifyEntries(first, entries);
  console.log(`OK: release ZIP is reproducible and matches all ${verified.length} distribution files byte for byte`);
  return verified;
}

if (require.main === module) verifyReleaseZip();
module.exports = { verifyReleaseZip };
