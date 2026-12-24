// Serves a minimal, zero-dependency Manifest V3 Chromium extension ZIP that
// sets the browser New Tab page to https://ai.royalarm.uk/{lang} (official API,
// works in Chrome, Edge, Brave, Opera, and Vivaldi without registry hacks).

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u16(v: number) {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, v, true);
  return b;
}

function u32(v: number) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v >>> 0, true);
  return b;
}

function buildZip(files: { name: string; content: string }[]): Uint8Array {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const data = enc.encode(file.content);
    const crc = crc32(data);

    const localHeader = new Uint8Array([
      ...u32(0x04034b50),
      ...u16(20),
      ...u16(0),
      ...u16(0), // store (no compression — instant & zero deps)
      ...u16(0),
      ...u16(0),
      ...u32(crc),
      ...u32(data.length),
      ...u32(data.length),
      ...u16(nameBytes.length),
      ...u16(0),
    ]);
    locals.push(localHeader, nameBytes, data);

    const centralHeader = new Uint8Array([
      ...u32(0x02014b50),
      ...u16(20),
      ...u16(20),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u32(crc),
      ...u32(data.length),
      ...u32(data.length),
      ...u16(nameBytes.length),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u32(0),
      ...u32(offset),
    ]);
    centrals.push(centralHeader, nameBytes);
    offset += localHeader.length + nameBytes.length + data.length;
  }

  const centralSize = centrals.reduce((sum, a) => sum + a.length, 0);
  const eocd = new Uint8Array([
    ...u32(0x06054b50),
    ...u16(0),
    ...u16(0),
    ...u16(files.length),
    ...u16(files.length),
    ...u32(centralSize),
    ...u32(offset),
    ...u16(0),
  ]);

  const total = offset + centralSize + eocd.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const part of [...locals, ...centrals, eocd]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

export function GET(request: Request) {
  const param = new URL(request.url).searchParams.get("lang");
  const lang = param === "en" || param === "ru" ? param : "hy";
  const targetUrl = `https://ai.royalarm.uk/${lang}`;

  const manifest = JSON.stringify(
    {
      manifest_version: 3,
      name: "Search New Tab — ai.royalarm.uk",
      version: "1.0.0",
      description: "Opens https://ai.royalarm.uk in every new browser tab.",
      chrome_url_overrides: {
        newtab: "newtab.html",
      },
      permissions: [],
    },
    null,
    2,
  );

  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Search</title>
  <meta http-equiv="refresh" content="0;url=${targetUrl}" />
  <style>html,body{margin:0;height:100%;background:#061020;color:#eef5fc;display:grid;place-items:center;font-family:system-ui,sans-serif;}a{color:#38bdf8;}</style>
</head>
<body>
  <p><a href="${targetUrl}">ai.royalarm.uk</a></p>
  <script src="newtab.js"></script>
</body>
</html>
`;

  const js = `window.location.replace("${targetUrl}");\n`;
  const readme = [
    "Search New Tab Extension (Chrome / Edge / Brave / Opera / Vivaldi)",
    "==================================================================",
    "1. Unzip this folder to a permanent location (e.g. Documents\\Search-NewTab).",
    "2. Open chrome://extensions (or edge://extensions / brave://extensions).",
    "3. Enable Developer mode (top-right toggle).",
    "4. Click 'Load unpacked' and choose the unzipped folder.",
    "5. Open a new tab — it opens " + targetUrl + " automatically.",
    "",
    "To uninstall: open chrome://extensions and click Remove.",
  ].join("\r\n");

  const zip = buildZip([
    { name: "manifest.json", content: manifest },
    { name: "newtab.html", content: html },
    { name: "newtab.js", content: js },
    { name: "README.txt", content: readme },
  ]);

  return new Response(Buffer.from(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="Search-NewTab-Extension.zip"',
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
    },
  });
}
