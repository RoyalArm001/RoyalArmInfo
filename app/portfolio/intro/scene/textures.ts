"use client";

import * as THREE from "three";

export interface PbrPair {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(canvas: HTMLCanvasElement, srgb = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

export function createRaisedFloorMaps(): PbrPair {
  const size = 512;
  const diff = document.createElement("canvas");
  diff.width = size;
  diff.height = size;
  const dctx = diff.getContext("2d")!;

  const rough = document.createElement("canvas");
  rough.width = size;
  rough.height = size;
  const rctx = rough.getContext("2d")!;

  // Base cool graphite-slate anti-static laminate
  dctx.fillStyle = "#222c3a";
  dctx.fillRect(0, 0, size, size);
  rctx.fillStyle = "#626262"; // smooth satin reflection
  rctx.fillRect(0, 0, size, size);

  // Subtle tile-to-tile tonal variation (2x2 tiles per repeat)
  const tones = ["#232e3d", "#202a38", "#212b3a", "#243040"];
  const rtones = ["#5b5b5b", "#686868", "#616161", "#575757"];
  const half = size / 2;
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      dctx.fillStyle = tones[ty * 2 + tx];
      dctx.fillRect(tx * half + 2, ty * half + 2, half - 4, half - 4);
      rctx.fillStyle = rtones[ty * 2 + tx];
      rctx.fillRect(tx * half + 2, ty * half + 2, half - 4, half - 4);

      // Subtle micro-speckle texture
      for (let i = 0; i < 180; i++) {
        const px = tx * half + 6 + ((i * 73 + ty * 19) % (half - 12));
        const py = ty * half + 6 + ((i * 137 + tx * 31) % (half - 12));
        dctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.032)" : "rgba(0,0,0,0.05)";
        dctx.fillRect(px, py, 2, 2);
      }

      // Metallic bevel seam around each raised floor tile
      dctx.strokeStyle = "#10161f";
      dctx.lineWidth = 4;
      dctx.strokeRect(tx * half + 2, ty * half + 2, half - 4, half - 4);
      dctx.strokeStyle = "rgba(130,165,205,0.16)";
      dctx.lineWidth = 1;
      dctx.strokeRect(tx * half + 5, ty * half + 5, half - 10, half - 10);
      rctx.strokeStyle = "#b0b0b0";
      rctx.lineWidth = 4;
      rctx.strokeRect(tx * half + 2, ty * half + 2, half - 4, half - 4);
    }
  }

  // Airflow perforation dots on one tile row for authentic Data Center floor feel
  dctx.fillStyle = "#0e141c";
  rctx.fillStyle = "#d8d8d8";
  for (let gx = 0; gx < 10; gx++) {
    for (let gy = 0; gy < 10; gy++) {
      const cx = half + 32 + gx * 20;
      const cy = 32 + gy * 20;
      dctx.beginPath();
      dctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      dctx.fill();
      rctx.beginPath();
      rctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  const map = finalizeTexture(diff, true, 11, 14);
  const roughnessMap = finalizeTexture(rough, false, 11, 14);
  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createWallPanelMaps(): PbrPair {
  const w = 512;
  const h = 512;
  const diff = document.createElement("canvas");
  diff.width = w;
  diff.height = h;
  const dctx = diff.getContext("2d")!;

  const rough = document.createElement("canvas");
  rough.width = w;
  rough.height = h;
  const rctx = rough.getContext("2d")!;

  dctx.fillStyle = "#263141";
  dctx.fillRect(0, 0, w, h);
  rctx.fillStyle = "#8a8a8a";
  rctx.fillRect(0, 0, w, h);

  // Subtle vertical brushed-steel architectural wall panels
  const panelW = w / 4;
  for (let i = 0; i < 4; i++) {
    const x = i * panelW;
    const grad = dctx.createLinearGradient(x, 0, x + panelW, 0);
    grad.addColorStop(0, "#243040");
    grad.addColorStop(0.5, "#2b3749");
    grad.addColorStop(1, "#222c3b");
    dctx.fillStyle = grad;
    dctx.fillRect(x, 0, panelW, h);

    // Recessed vertical joint seam
    dctx.fillStyle = "#121923";
    dctx.fillRect(x, 0, 4, h);
    dctx.fillStyle = "rgba(155, 190, 225, 0.14)";
    dctx.fillRect(x + 4, 0, 2, h);

    // Subtle horizontal mid-seam
    dctx.fillStyle = "rgba(12, 18, 26, 0.65)";
    dctx.fillRect(x, h * 0.56, panelW, 3);
    rctx.fillStyle = "#b5b5b5";
    rctx.fillRect(x, 0, 4, h);
  }

  // Fine industrial grain lines
  for (let y = 0; y < h; y += 8) {
    dctx.fillStyle = "rgba(255,255,255,0.014)";
    dctx.fillRect(0, y, w, 1);
  }

  const map = finalizeTexture(diff, true, 3, 1);
  const roughnessMap = finalizeTexture(rough, false, 3, 1);
  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createBrushedMetalTexture(baseHex = "#1f2733", lineAlpha = 0.055): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const a = (((y * 29) % 11) / 11) * lineAlpha;
    ctx.fillStyle = y % 4 === 0 ? `rgba(210,228,250,${a.toFixed(3)})` : `rgba(0,0,0,${(a * 0.9).toFixed(3)})`;
    ctx.fillRect(0, y, 256, 1);
  }
  return finalizeTexture(c, true, 1, 1);
}

export function createPerfMeshTexture(bg = "#131922", hole = "#05070a", repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = hole;

  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 16; col++) {
      const ox = row % 2 === 0 ? 4 : 8;
      ctx.beginPath();
      ctx.arc(col * 8 + ox, row * 8 + 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(c, true, repeatX, repeatY);
}

export function createRackRailTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#2b3544";
  ctx.fillRect(0, 0, 64, 1024);

  ctx.strokeStyle = "rgba(180, 200, 224, 0.22)";
  ctx.fillStyle = "#9fb3cc";
  ctx.font = "600 13px ui-monospace, Consolas, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  const units = 42;
  const step = 1024 / units;
  for (let i = 0; i < units; i++) {
    const y = i * step;
    const uNum = String(units - i).padStart(2, "0");
    // Unit divider line
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(64, y);
    ctx.stroke();

    // Square cage-nut holes
    ctx.fillStyle = "#0b0f16";
    ctx.fillRect(10, y + step * 0.22, 8, 6);
    ctx.fillRect(10, y + step * 0.62, 8, 6);

    // Every 2U printed number clearly readable
    if ((units - i) % 2 === 0 || i === 0 || i === units - 1) {
      ctx.fillStyle = "#adc0d8";
      ctx.fillText(uNum, 56, y + step * 0.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}
