// SVG dimensions are in drawing units. Keep paper sizes in mm until printing.
(function (root) {
  "use strict";
  const sizes = { A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
  function plan(box, format, orientation, readable, font) {
    const [short, long] = sizes[format];
    function arrange(width, height) {
      const w = width - 20, h = height - 26; // margins and a line for sheet numbers
      const fit = Math.min(w / box.width, h / box.height);
      const scale = readable ? Math.max(fit, 10 * 25.4 / (72 * font)) : fit;
      const pageW = w / scale, pageH = h / scale;
      // Repeat a portrait's width across joins, so a name cut on one
      // sheet can also be read in full on the neighbouring sheet.
      const overlap = Math.min(216, pageW / 2, pageH / 2);
      const count = (length, size) => Math.max(1, Math.ceil((length - overlap) / (size - overlap) - 1e-8));
      const cols = count(box.width, pageW), rows = count(box.height, pageH);
      const strideX = pageW - overlap, strideY = pageH - overlap;
      const startX = box.x + (box.width - pageW - (cols - 1) * strideX) / 2;
      const startY = box.y + (box.height - pageH - (rows - 1) * strideY) / 2;
      const pages = [];
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          pages.push({ row, col, x: startX + col * strideX, y: startY + row * strideY, width: pageW, height: pageH });
        }
      }
      return { width, height, cols, rows, points: font * scale * 72 / 25.4, pages };
    }
    const portrait = arrange(short, long), landscape = arrange(long, short);
    if (orientation === "portrait") return portrait;
    if (orientation === "landscape") return landscape;
    if (portrait.pages.length !== landscape.pages.length) {
      return portrait.pages.length < landscape.pages.length ? portrait : landscape;
    }
    return portrait.points > landscape.points ? portrait : landscape;
  }
  const api = { sizes, plan };
  if (typeof module !== "undefined") module.exports = api;
  else root.FTPrintPlan = api;
})(globalThis);
