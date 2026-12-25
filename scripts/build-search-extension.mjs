// Builds clean production Manifest V3 ZIP packages for RoyalArm Search New Tab
// with zero external dependencies (CRC32 + STORE method).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "extensions", "royalarm-search-newtab");
const FILES = [
  "manifest.json",
  "newtab.html",
  "newtab.css",
  "newtab.js",
  "README.txt",
  "icons/icon-16.png",
  "icons/icon-32.png",
  "icons/icon-48.png",
  "icons/icon-128.png",
];

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u16(v) {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(v, 0);
  return b;
}

function u32(v) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v >>> 0, 0);
  return b;
}

function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBytes = Buffer.from(entry.name, "utf8");
    const data = entry.data;
    const crc = crc32(data);
    const localHeader = Buffer.concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(nameBytes.length),
      u16(0),
    ]);
    locals.push(localHeader, nameBytes, data);
    const centralHeader = Buffer.concat([
      u32(0x02014b50),
      u16(20),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(nameBytes.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
    ]);
    centrals.push(centralHeader, nameBytes);
    offset += localHeader.length + nameBytes.length + data.length;
  }
  const centralSize = centrals.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(entries.length),
    u16(entries.length),
    u32(centralSize),
    u32(offset),
    u16(0),
  ]);
  return Buffer.concat([...locals, ...centrals, eocd]);
}

const entries = FILES.map((rel) => ({
  name: rel,
  data: readFileSync(path.join(SRC_DIR, rel)),
}));

const zipBuf = buildZip(entries);
const publicOut = path.join(ROOT, "public", "downloads", "RoyalArm-Search-NewTab-Extension.zip");
const storeOut = path.join(ROOT, "extensions", "dist", "RoyalArm-Search-ChromeWebStore.zip");
mkdirSync(path.dirname(publicOut), { recursive: true });
mkdirSync(path.dirname(storeOut), { recursive: true });
writeFileSync(publicOut, zipBuf);
writeFileSync(storeOut, zipBuf);
console.log(`Built ${publicOut} (${zipBuf.length} bytes, ${entries.length} files)`);
console.log(`Built ${storeOut} (${zipBuf.length} bytes, ${entries.length} files)`);
