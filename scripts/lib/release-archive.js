"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { readJson, resolveAsset, validateReleaseAssets } = require("./release-assets");

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  return value;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}

function createArchive(entries) {
  const local = [];
  const central = [];
  let offset = 0;
  let centralSize = 0;

  for (const { file, bytes } of entries) {
    const name = Buffer.from(file, "utf8");
    const crc = crc32(bytes);

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x800, 6); // UTF-8 names
    header.writeUInt16LE(33, 12); // 1980-01-01
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(bytes.length, 18);
    header.writeUInt32LE(bytes.length, 22);
    header.writeUInt16LE(name.length, 26);

    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50);
    record.writeUInt16LE(20, 4);
    header.copy(record, 6, 4, 28); // version, flags, method, date, CRC, sizes, name length
    record.writeUInt32LE(offset, 42);

    local.push(header, name, bytes);
    central.push(record, name);
    offset += header.length + name.length + bytes.length;
    centralSize += record.length + name.length;
  }

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

function getReleaseEntries(rootDir) {
  const { files, manifest, root } = validateReleaseAssets(rootDir);
  const pkg = readJson(path.join(root, "package.json"));
  const version = pkg.version;
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version) || version !== manifest.version) {
    throw new Error(`Expected matching release versions, package=${version}, manifest=${manifest.version}`);
  }
  const entries = files.map((file) => ({ file, bytes: fs.readFileSync(resolveAsset(root, file)) }));
  return { entries, root, version };
}

function writeReleaseArchive(rootDir) {
  const { entries, root, version } = getReleaseEntries(rootDir);
  const dist = path.join(root, "dist");
  fs.mkdirSync(dist, { recursive: true });
  if (fs.realpathSync(dist) !== dist) throw new Error("Expected dist to be a local directory");
  const filename = path.join(dist, `OctoRU-v${version}.zip`);
  const bytes = createArchive(entries);
  fs.writeFileSync(filename, bytes);
  return { filename, size: bytes.length };
}

module.exports = { crc32, getReleaseEntries, writeReleaseArchive };
