"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { BOOT_MESSAGES, RESTART_TIMELINE, type IntroPhase, type IntroState } from "../controller";
import type { LiveSceneState } from "./ServerRack3D";
import { MOUSE_DESK_LOCAL, type ComputerInteractionState } from "./CharacterRig3D";
import { createBrushedMetalTexture, createPerfMeshTexture } from "./textures";

interface DesktopComputer3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  phase: IntroPhase;
  introState?: IntroState;
  visibleBootCount: number;
  restartElapsedMs: number;
  restartLocked: boolean;
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
  interactionRef?: React.MutableRefObject<ComputerInteractionState>;
  onRestartClick: () => void;
}

// Button hit area in UV coordinates (0..1 bottom-left origin)
const BTN_UV = {
  minX: 0.25,
  maxX: 0.75,
  minY: 0.22,
  maxY: 0.37,
};

const TICKER_MESSAGES = [
  "DIAG> Interface eth0 carrier LOST — retrying handshake",
  "DIAG> ICMP probe 10.10.0.1 timeout (4/4 packets lost)",
  "DIAG> Watchdog awaiting manual operator recovery",
  "DIAG> Storage RAID-6 array idle — standby mode",
];

const COLOR_RED = new THREE.Color("#ff2d2d");
const COLOR_AMBER = new THREE.Color("#ffb020");
const COLOR_GREEN = new THREE.Color("#22e578");
const COLOR_OFF = new THREE.Color("#11161f");
const TMP_COLOR = new THREE.Color();

function isInsideButton(uv?: THREE.Vector2): boolean {
  if (!uv) return false;
  return (
    uv.x >= BTN_UV.minX &&
    uv.x <= BTN_UV.maxX &&
    uv.y >= BTN_UV.minY &&
    uv.y <= BTN_UV.maxY
  );
}

function drawScanlines(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "rgba(255,255,255,0.016)";
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1);
}

function drawMonitorCursor(ctx: CanvasRenderingContext2D, x: number, y: number, pressed: boolean) {
  ctx.save();
  ctx.translate(x, y);
  const s = pressed ? 0.88 : 1.0;
  ctx.scale(s, s);
  ctx.shadowColor = "rgba(85,201,165,0.85)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#f4f8ff";
  ctx.strokeStyle = "#08121a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 32);
  ctx.lineTo(9, 24);
  ctx.lineTo(15, 36);
  ctx.lineTo(20, 33);
  ctx.lineTo(14, 21);
  ctx.lineTo(25, 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMonitorCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: IntroPhase,
  introState: IntroState,
  hovered: boolean,
  pressed: boolean,
  cursorState: { visible: boolean; x: number; y: number } | null,
  bootCount: number,
  restartElapsedMs: number,
  animTick: number,
) {
  if (introState === "LANGUAGE_SELECTION") {
    // Sleek dark-glass turquoise OS glow behind the crisp DOM <Html transform> language cards
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, 24, w * 0.5, h * 0.48, w * 0.65);
    grad.addColorStop(0, "rgba(85,201,165,0.22)");
    grad.addColorStop(0.6, "rgba(10,22,32,0.92)");
    grad.addColorStop(1, "rgba(5,9,15,0.98)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(85,201,165,0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    return;
  }
  if (phase === "power_off" || (phase === "shutdown" && restartElapsedMs >= 980)) {
    ctx.fillStyle = "#04060a";
    ctx.fillRect(0, 0, w, h);
    if (phase === "shutdown" && restartElapsedMs >= 980 && restartElapsedMs < 1180) {
      const k = 1 - (restartElapsedMs - 980) / 200;
      ctx.fillStyle = `rgba(255,140,80,${(k * 0.85).toFixed(3)})`;
      ctx.fillRect(w * 0.08, h * 0.5 - 3, w * 0.84, 6);
    }
    return;
  }

  ctx.fillStyle =
    phase === "online" || phase === "scene_fade" || phase === "booting"
      ? "#050b0c"
      : "#090609";
  ctx.fillRect(0, 0, w, h);

  if (phase === "shutdown") {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, w * 0.55);
    grad.addColorStop(0, "rgba(255,145,45,0.22)");
    grad.addColorStop(1, "rgba(4,6,10,0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawScanlines(ctx, w, h);

    ctx.strokeStyle = "rgba(255,150,60,0.52)";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 50px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#ff9d42";
    ctx.shadowColor = "rgba(255,140,50,0.65)";
    ctx.shadowBlur = 18;
    ctx.fillText("SYSTEM SHUTTING DOWN", w / 2, h * 0.44);
    ctx.shadowBlur = 0;

    const p = Math.min(1, restartElapsedMs / 940);
    ctx.strokeStyle = "rgba(255,150,60,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.22, h * 0.59, w * 0.56, 18);
    ctx.fillStyle = "#ff8533";
    ctx.fillRect(w * 0.22 + 3, h * 0.59 + 3, Math.max(0, (w * 0.56 - 6) * (1 - p)), 12);

    ctx.font = "500 20px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#b0bac8";
    ctx.fillText("Stopping fans and draining rack power rails...", w / 2, h * 0.70);
    return;
  }

  if (phase === "booting") {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, 24, w * 0.5, h * 0.48, w * 0.65);
    grad.addColorStop(0, "rgba(34,229,120,0.16)");
    grad.addColorStop(1, "rgba(4,9,8,0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawScanlines(ctx, w, h);

    ctx.strokeStyle = "rgba(34,229,120,0.48)";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    ctx.fillStyle = "#22e578";
    ctx.font = "600 21px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ROYALARM // SYSTEM BOOT SEQUENCE", 46, 58);

    ctx.strokeStyle = "rgba(34,229,120,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 84);
    ctx.lineTo(w - 42, 84);
    ctx.stroke();

    const list = BOOT_MESSAGES.slice(0, Math.max(0, bootCount));
    ctx.font = "500 24px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    list.forEach((msg, idx) => {
      const y = 130 + idx * 46;
      ctx.fillStyle = "#22e578";
      ctx.fillText("[ OK ]", 52, y);
      ctx.fillStyle = "#e8edf3";
      ctx.fillText(msg.text.replace("[ OK ] ", ""), 168, y);
    });

    const p = Math.min(
      1,
      Math.max(
        0,
        (restartElapsedMs - RESTART_TIMELINE.POWER_OFF_END_MS) /
          (RESTART_TIMELINE.BOOT_END_MS - RESTART_TIMELINE.POWER_OFF_END_MS),
      ),
    );
    ctx.fillStyle = "rgba(34,229,120,0.18)";
    ctx.fillRect(48, h - 54, w - 96, 10);
    ctx.fillStyle = "#22e578";
    ctx.fillRect(48, h - 54, (w - 96) * p, 10);
    return;
  }

  if (phase === "online" || phase === "scene_fade") {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 24, w * 0.5, h * 0.45, w * 0.62);
    grad.addColorStop(0, "rgba(34,229,120,0.26)");
    grad.addColorStop(0.55, "rgba(10,65,42,0.16)");
    grad.addColorStop(1, "rgba(4,9,10,0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawScanlines(ctx, w, h);

    ctx.strokeStyle = "rgba(34,229,120,0.68)";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    ctx.fillStyle = "#22e578";
    ctx.beginPath();
    ctx.arc(54, 58, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "600 21px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "rgba(155,248,195,0.95)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ROYALARM // SYSTEM RECOVERY", 78, 58);
    ctx.textAlign = "right";
    ctx.fillStyle = "#22e578";
    ctx.fillText("LINK: UP", w - 46, 58);

    ctx.strokeStyle = "rgba(34,229,120,0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 88);
    ctx.lineTo(w - 42, 88);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(34,229,120,0.75)";
    ctx.shadowBlur = 24;
    ctx.font = "700 68px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#22e578";
    ctx.fillText("SYSTEM ONLINE", w / 2, 240);

    ctx.shadowBlur = 0;
    ctx.font = "600 30px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#e8edf3";
    ctx.fillText("CONNECTION ESTABLISHED", w / 2, 316);

    ctx.fillStyle = "rgba(34,229,120,0.16)";
    ctx.strokeStyle = "rgba(34,229,120,0.7)";
    ctx.lineWidth = 2;
    ctx.fillRect(w * 0.29, 368, w * 0.42, 54);
    ctx.strokeRect(w * 0.29, 368, w * 0.42, 54);
    ctx.font = "600 22px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#62f7a4";
    ctx.fillText("ALL SERVICES NOMINAL", w / 2, 396);

    // Animated green network bars
    for (let i = 0; i < 8; i++) {
      const barH = 8 + ((Math.sin(animTick * 1.4 + i * 0.9) + 1) * 10);
      ctx.fillStyle = "#22e578";
      ctx.fillRect(w - 146 + i * 12, h - 34 - barH, 8, barH);
    }

    ctx.font = "500 18px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#8ca89a";
    ctx.textAlign = "left";
    ctx.fillText("STATUS: HEALTHY // 0 ERRORS", 46, h - 44);
    return;
  }

  // ===== FAILURE SCREEN (error_404 / server_scene) =====
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 24, w * 0.5, h * 0.42, w * 0.62);
  grad.addColorStop(0, hovered ? "rgba(255,48,48,0.28)" : "rgba(255,48,48,0.18)");
  grad.addColorStop(0.55, "rgba(110,18,22,0.1)");
  grad.addColorStop(1, "rgba(7,9,13,0.96)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  drawScanlines(ctx, w, h);

  ctx.strokeStyle = "rgba(255,60,60,0.6)";
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Header bar
  const dotBright = animTick % 2 === 0;
  ctx.fillStyle = dotBright ? "#ff3030" : "#8a2020";
  ctx.beginPath();
  ctx.arc(54, 58, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "600 21px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#f2b8b8";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("ROYALARM // SYSTEM RECOVERY", 78, 58);

  // Small network activity bars (flashing red/dead)
  for (let i = 0; i < 6; i++) {
    const active = ((animTick + i) % 5) === 0;
    ctx.fillStyle = active ? "#ff4040" : "rgba(255,60,60,0.24)";
    ctx.fillRect(w - 122 + i * 12, 48 + (active ? 0 : 8), 8, active ? 18 : 10);
  }

  ctx.strokeStyle = "rgba(255,58,58,0.34)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 88);
  ctx.lineTo(w - 42, 88);
  ctx.stroke();

  // Vector warning icon + Title (renders cleanly on every OS/font)
  const warnX = w / 2 - 278;
  const warnY = 166;
  ctx.save();
  ctx.strokeStyle = "#ff3b3b";
  ctx.fillStyle = "rgba(255,59,59,0.22)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(warnX, warnY - 24);
  ctx.lineTo(warnX + 26, warnY + 20);
  ctx.lineTo(warnX - 26, warnY + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ff5a5a";
  ctx.fillRect(warnX - 2.5, warnY - 10, 5, 16);
  ctx.beginPath();
  ctx.arc(warnX, warnY + 12, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(255,48,48,0.78)";
  ctx.shadowBlur = 22;
  ctx.font = "700 54px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#ff3b3b";
  ctx.fillText("SYSTEM FAILURE", w / 2 + 22, 166);
  ctx.shadowBlur = 0;

  // Subtitle lines (exact prompt spec)
  ctx.font = "600 28px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#edf1f6";
  ctx.fillText("SERVER OFFLINE", w / 2, 228);

  ctx.font = "500 22px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#b8c3d2";
  ctx.fillText("NETWORK CONNECTION LOST", w / 2, 268);

  ctx.font = "600 21px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#ff7878";
  ctx.fillText("ERROR CODE: 404", w / 2, 304);

  // Interactive Restart Button (supports real mouse hover AND remote character click depression!)
  const bx = BTN_UV.minX * w + (pressed ? 6 : 0);
  const bw = (BTN_UV.maxX - BTN_UV.minX) * w - (pressed ? 12 : 0);
  const by = (1 - BTN_UV.maxY) * h + (pressed ? 5 : 0);
  const bh = (BTN_UV.maxY - BTN_UV.minY) * h - (pressed ? 8 : 0);

  ctx.save();
  ctx.fillStyle = pressed ? "#cc1e1e" : hovered ? "#ff3030" : "rgba(255,48,48,0.16)";
  ctx.strokeStyle = pressed ? "#ffffff" : hovered ? "#ff9898" : "#ff3d3d";
  ctx.lineWidth = pressed ? 5 : hovered ? 4 : 3;
  if (hovered || pressed) {
    ctx.shadowColor = pressed ? "rgba(255,180,180,0.95)" : "rgba(255,48,48,0.9)";
    ctx.shadowBlur = pressed ? 32 : 26;
  }
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeRect(bx, by, bw, bh);
  ctx.restore();

  // Vector power icon inside Restart button (guaranteed sharp across all fonts)
  const pwrCx = w / 2 - 166;
  const pwrCy = by + bh / 2;
  const btnFg = pressed ? "#ffffff" : hovered ? "#04060a" : "#ff6868";
  ctx.save();
  ctx.strokeStyle = btnFg;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(pwrCx, pwrCy + 1, 11, -Math.PI * 0.3, Math.PI * 1.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pwrCx, pwrCy - 12);
  ctx.lineTo(pwrCx, pwrCy);
  ctx.stroke();
  ctx.restore();

  ctx.font = "700 30px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = btnFg;
  ctx.fillText("RESTART SERVER", w / 2 + 16, by + bh / 2 + 1);

  // Footer live diagnostic ticker + blinking cursor
  ctx.strokeStyle = "rgba(255,58,58,0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, h - 72);
  ctx.lineTo(w - 42, h - 72);
  ctx.stroke();

  const msg = TICKER_MESSAGES[Math.floor(animTick / 4) % TICKER_MESSAGES.length];
  ctx.font = "500 18px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#9aa7b8";
  ctx.textAlign = "left";
  const cursor = animTick % 2 === 0 ? " ▌" : "";
  ctx.fillText(msg + cursor, 46, h - 44);

  if (cursorState?.visible) {
    drawMonitorCursor(ctx, cursorState.x, cursorState.y, pressed);
  }
}

export default function DesktopComputer3D({
  position = [1.06, 0, 0.22],
  rotation = [0, -0.30, 0],
  phase,
  introState = "ERROR_404",
  visibleBootCount,
  restartElapsedMs,
  restartLocked,
  sceneStateRef,
  interactionRef,
  onRestartClick,
}: DesktopComputer3DProps) {
  const [hovered, setHovered] = useState(false);
  const [animTick, setAnimTick] = useState(0);
  const mouseRef = useRef<THREE.Group>(null);
  const lastRemoteRedrawRef = useRef(0);
  const keycapsRef = useRef<THREE.InstancedMesh>(null);
  const fanRefs = useRef<(THREE.Group | null)[]>([null, null, null]);
  const fanSpeedRef = useRef(1.0);
  const pwrLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const hddLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const kbBacklightRef = useRef<THREE.MeshStandardMaterial>(null);
  const fanGlowRef = useRef<THREE.MeshStandardMaterial>(null);
  const chinLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const screenGlowRef = useRef<THREE.PointLight>(null);

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 576;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas: c, texture: tex };
  }, []);

  // Gentle 500ms ticker for blinking cursor, network bars, and live diagnostic line
  useEffect(() => {
    if (phase !== "server_scene" && phase !== "online") return;
    const id = window.setInterval(() => setAnimTick((n) => n + 1), 500);
    return () => window.clearInterval(id);
  }, [phase]);

  const canvasStep =
    phase === "shutdown"
      ? restartElapsedMs >= 1_180
        ? 20
        : restartElapsedMs >= 980
          ? 19
          : Math.floor(restartElapsedMs / 90)
      : phase === "booting"
        ? visibleBootCount * 10 + Math.floor((restartElapsedMs - RESTART_TIMELINE.POWER_OFF_END_MS) / 280)
        : animTick;

  useEffect(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const st = interactionRef?.current;
    const remoteHover = Boolean(st?.active && st.buttonHovered);
    const remotePress = Boolean(st?.active && st.buttonPressed);
    const cursorState = st?.active
      ? { visible: st.cursorVisible, x: st.cursorX, y: st.cursorY }
      : null;
    drawMonitorCanvas(
      ctx,
      canvas.width,
      canvas.height,
      phase,
      introState,
      (hovered && !restartLocked) || remoteHover,
      remotePress,
      cursorState,
      visibleBootCount,
      restartElapsedMs,
      animTick,
    );
    texture.needsUpdate = true;
  }, [canvas, texture, phase, introState, hovered, restartLocked, visibleBootCount, canvasStep, animTick, interactionRef]);

  useEffect(() => {
    if (restartLocked) {
      setHovered(false);
      document.body.style.cursor = "";
    }
  }, [restartLocked]);

  useEffect(() => {
    return () => {
      texture.dispose();
      document.body.style.cursor = "";
    };
  }, [texture]);

  const res = useMemo(() => {
    const deskTex = createBrushedMetalTexture("#1f2835", 0.06);
    const towerTex = createBrushedMetalTexture("#202937", 0.075);
    const frontMeshTex = createPerfMeshTexture("#18202c", "#06090f", 5, 10);

    const deskTopMat = new THREE.MeshStandardMaterial({
      map: deskTex,
      metalness: 0.42,
      roughness: 0.46,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: "#384558",
      metalness: 0.84,
      roughness: 0.30,
    });
    const chassisMat = new THREE.MeshStandardMaterial({
      map: towerTex,
      metalness: 0.72,
      roughness: 0.34,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: "#11161f",
      metalness: 0.45,
      roughness: 0.62,
    });
    const perfMat = new THREE.MeshStandardMaterial({
      map: frontMeshTex,
      metalness: 0.56,
      roughness: 0.50,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: "#7ca2cc",
      metalness: 0.15,
      roughness: 0.08,
      transparent: true,
      opacity: 0.16,
    });
    const screenSheenMat = new THREE.MeshBasicMaterial({
      color: "#c7dcf5",
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
    });
    const padMat = new THREE.MeshStandardMaterial({
      color: "#141a24",
      metalness: 0.1,
      roughness: 0.88,
    });
    const cableMat = new THREE.MeshStandardMaterial({
      color: "#1b222d",
      metalness: 0.18,
      roughness: 0.6,
    });
    const keycapMat = new THREE.MeshStandardMaterial({
      color: "#2b3545",
      metalness: 0.25,
      roughness: 0.55,
    });
    const fanBladeMat = new THREE.MeshStandardMaterial({
      color: "#7287a3",
      metalness: 0.72,
      roughness: 0.28,
    });
    const usbBlueMat = new THREE.MeshStandardMaterial({
      color: "#2880d8",
      metalness: 0.3,
      roughness: 0.4,
    });

    const mkCable = (pts: [number, number, number][], r = 0.008) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 6, false);

    const dpCable = mkCable([
      [-0.14, 0.32, -0.14],
      [-0.14, 0.12, -0.22],
      [0.24, 0.02, -0.28],
      [0.64, 0.14, -0.34],
    ], 0.0085);
    const pwrCable = mkCable([
      [0.78, -0.02, -0.36],
      [0.78, -0.14, -0.44],
      [0.22, -0.24, -0.42],
    ], 0.0095);
    const mouseCable = mkCable([
      [MOUSE_DESK_LOCAL[0], -0.182, MOUSE_DESK_LOCAL[2] - 0.06],
      [MOUSE_DESK_LOCAL[0] - 0.04, -0.185, 0.02],
      [0.24, -0.188, -0.24],
    ], 0.0045);

    // Full-size 5-row keyboard keycap matrix (66 keys in 1 InstancedMesh!)
    const keyTransforms: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    const rows = [14, 14, 13, 12, 7];
    rows.forEach((cols, rIdx) => {
      const z = -0.068 + rIdx * 0.034;
      for (let c = 0; c < cols; c++) {
        let sx = 0.034;
        let x = -0.29 + c * 0.0445;
        if (rIdx === 4 && c === 3) {
          sx = 0.175;
          x = -0.02;
        } else if (rIdx === 4 && c > 3) {
          x = 0.105 + (c - 4) * 0.052;
        }
        keyTransforms.push({ pos: [x, 0.02, z], scale: [sx, 0.015, 0.027] });
      }
    });

    return {
      deskTex,
      towerTex,
      frontMeshTex,
      deskTopMat,
      steelMat,
      chassisMat,
      darkMat,
      perfMat,
      glassMat,
      screenSheenMat,
      padMat,
      cableMat,
      keycapMat,
      fanBladeMat,
      usbBlueMat,
      dpCable,
      pwrCable,
      mouseCable,
      keyTransforms,
    };
  }, []);

  useEffect(() => {
    const mesh = keycapsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    res.keyTransforms.forEach((k, i) => {
      dummy.position.set(k.pos[0], k.pos[1], k.pos[2]);
      dummy.scale.set(k.scale[0], k.scale[1], k.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [res]);

  useEffect(() => {
    return () => {
      res.deskTex.dispose();
      res.towerTex.dispose();
      res.frontMeshTex.dispose();
      res.deskTopMat.dispose();
      res.steelMat.dispose();
      res.chassisMat.dispose();
      res.darkMat.dispose();
      res.perfMat.dispose();
      res.glassMat.dispose();
      res.screenSheenMat.dispose();
      res.padMat.dispose();
      res.cableMat.dispose();
      res.keycapMat.dispose();
      res.fanBladeMat.dispose();
      res.usbBlueMat.dispose();
      res.dpCable.dispose();
      res.pwrCable.dispose();
      res.mouseCable.dispose();
    };
  }, [res]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const { phase: livePhase, restartElapsedMs: liveMs } = sceneStateRef.current;

    // Fan speed curve: spin in server_scene -> slow to stop in shutdown -> 0 in power_off -> spin up in booting -> full in online
    let targetFan = 1.0;
    if (livePhase === "shutdown") {
      targetFan = 0;
    } else if (livePhase === "power_off") {
      targetFan = 0;
    } else if (livePhase === "booting") {
      targetFan = THREE.MathUtils.clamp((liveMs - RESTART_TIMELINE.POWER_OFF_END_MS) / 2_200, 0.15, 1.15);
    } else if (livePhase === "online" || livePhase === "scene_fade") {
      targetFan = 1.1;
    }
    fanSpeedRef.current = THREE.MathUtils.lerp(fanSpeedRef.current, targetFan, livePhase === "shutdown" ? 0.045 : 0.06);
    for (let i = 0; i < 3; i++) {
      const f = fanRefs.current[i];
      if (f) f.rotation.z -= fanSpeedRef.current * dt * (8.2 + i * 0.9);
    }

    // Sync physical mouse slide/click AND smooth monitor cursor redraws during character interaction
    if (interactionRef && livePhase === "server_scene") {
      const st = interactionRef.current;
      if (mouseRef.current) {
        mouseRef.current.position.set(
          MOUSE_DESK_LOCAL[0] + (st.active ? st.mouseOffsetX : 0),
          MOUSE_DESK_LOCAL[1] - (st.active && st.mousePressed ? 0.005 : 0),
          MOUSE_DESK_LOCAL[2] + (st.active ? st.mouseOffsetZ : 0),
        );
      }
      const nowMs = performance.now();
      if (st.active && introState !== "LANGUAGE_SELECTION" && nowMs - lastRemoteRedrawRef.current >= 120) {
        lastRemoteRedrawRef.current = nowMs;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          drawMonitorCanvas(
            ctx,
            canvas.width,
            canvas.height,
            livePhase,
            introState,
            (hovered && !restartLocked) || st.buttonHovered,
            st.buttonPressed,
            { visible: st.cursorVisible, x: st.cursorX, y: st.cursorY },
            visibleBootCount,
            liveMs,
            animTick,
          );
          texture.needsUpdate = true;
        }
      }
    }

    const applyLed = (mat: THREE.MeshStandardMaterial | null, c: THREE.Color, intensity: number) => {
      if (!mat) return;
      mat.color.copy(c);
      mat.emissive.copy(c);
      mat.emissiveIntensity = intensity;
    };

    if (livePhase === "error_404" || livePhase === "server_scene") {
      applyLed(pwrLedRef.current, COLOR_RED, 2.5);
      applyLed(hddLedRef.current, COLOR_RED, Math.sin(t * 7.2) > 0.1 ? 2.6 : 0.25);
      applyLed(kbBacklightRef.current, COLOR_RED, 0.65);
      applyLed(fanGlowRef.current, COLOR_RED, 0.85);
      applyLed(chinLedRef.current, COLOR_RED, 2.4);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_RED);
        screenGlowRef.current.intensity = (hovered ? 1.15 : 0.72) + Math.sin(t * 2.2) * 0.08;
      }
    } else if (livePhase === "shutdown") {
      const k = THREE.MathUtils.clamp(1 - liveMs / 1_100, 0, 1);
      applyLed(pwrLedRef.current, COLOR_AMBER, k * 2.1);
      applyLed(hddLedRef.current, COLOR_RED, k > 0.2 ? k * 1.8 : 0);
      applyLed(kbBacklightRef.current, COLOR_AMBER, k * 0.55);
      applyLed(fanGlowRef.current, COLOR_AMBER, k * 0.65);
      applyLed(chinLedRef.current, COLOR_AMBER, k * 1.9);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_AMBER);
        screenGlowRef.current.intensity = k * 0.7;
      }
    } else if (livePhase === "power_off") {
      applyLed(pwrLedRef.current, COLOR_OFF, 0);
      applyLed(hddLedRef.current, COLOR_OFF, 0);
      applyLed(kbBacklightRef.current, COLOR_OFF, 0);
      applyLed(fanGlowRef.current, COLOR_OFF, 0);
      applyLed(chinLedRef.current, COLOR_OFF, 0);
      if (screenGlowRef.current) screenGlowRef.current.intensity = 0;
    } else if (livePhase === "booting") {
      const p = THREE.MathUtils.clamp(
        (liveMs - RESTART_TIMELINE.POWER_OFF_END_MS) /
          (RESTART_TIMELINE.BOOT_END_MS - RESTART_TIMELINE.POWER_OFF_END_MS),
        0,
        1,
      );
      TMP_COLOR.copy(COLOR_AMBER).lerp(COLOR_GREEN, Math.max(0, (p - 0.25) / 0.75));
      applyLed(pwrLedRef.current, TMP_COLOR, 2.2);
      applyLed(hddLedRef.current, TMP_COLOR, Math.sin(t * 14) > 0 ? 2.5 : 0.35);
      applyLed(kbBacklightRef.current, TMP_COLOR, 0.35 + p * 0.45);
      applyLed(fanGlowRef.current, TMP_COLOR, 0.45 + p * 0.55);
      applyLed(chinLedRef.current, TMP_COLOR, 2.2);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_GREEN);
        screenGlowRef.current.intensity = 0.35 + p * 0.62;
      }
    } else {
      applyLed(pwrLedRef.current, COLOR_GREEN, 2.4);
      applyLed(hddLedRef.current, COLOR_GREEN, Math.sin(t * 5.8) > 0.3 ? 2.2 : 0.45);
      applyLed(kbBacklightRef.current, COLOR_GREEN, 0.72);
      applyLed(fanGlowRef.current, COLOR_GREEN, 0.92);
      applyLed(chinLedRef.current, COLOR_GREEN, 2.3);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_GREEN);
        screenGlowRef.current.intensity = 0.85 + Math.sin(t * 1.8) * 0.08;
      }
    }
  });

  const handleMove = (e: ThreeEvent<PointerEvent>) => {
    if (phase !== "server_scene" || restartLocked) {
      setHovered(false);
      document.body.style.cursor = "";
      return;
    }
    e.stopPropagation();
    const hit = isInsideButton(e.uv);
    setHovered(hit);
    document.body.style.cursor = hit ? "pointer" : "";
  };

  const handleOut = () => {
    setHovered(false);
    document.body.style.cursor = "";
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (phase !== "server_scene" || restartLocked) return;
    e.stopPropagation();
    if (isInsideButton(e.uv)) {
      setHovered(false);
      document.body.style.cursor = "";
      onRestartClick();
    }
  };

  const deskY = -0.22;

  return (
    <group position={position} rotation={rotation} name="desktop-workstation">
      {/* Dark Graphite IT Workstation Desk */}
      <mesh position={[0.16, deskY, 0.02]} castShadow receiveShadow material={res.deskTopMat}>
        <boxGeometry args={[2.00, 0.052, 0.90]} />
      </mesh>
      <mesh position={[0.16, deskY, 0.474]} material={res.steelMat}>
        <boxGeometry args={[2.00, 0.044, 0.014]} />
      </mesh>
      {/* Cable grommet ring */}
      <mesh position={[0.24, deskY + 0.028, -0.26]} material={res.steelMat}>
        <cylinderGeometry args={[0.045, 0.045, 0.008, 16]} />
      </mesh>
      {/* 4 Steel Desk Legs + Leveling Feet grounded flush at y = -1.35 */}
      {[
        [-0.74, -0.79, -0.35],
        [1.06, -0.79, -0.35],
        [-0.74, -0.79, 0.39],
        [1.06, -0.79, 0.39],
      ].map((leg, i) => (
        <group key={i} position={leg as [number, number, number]}>
          <mesh castShadow receiveShadow material={res.steelMat}>
            <boxGeometry args={[0.056, 1.09, 0.056]} />
          </mesh>
          <mesh position={[0, -0.555, 0]} material={res.darkMat}>
            <cylinderGeometry args={[0.04, 0.044, 0.02, 12]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.16, -1.04, -0.35]} material={res.steelMat}>
        <boxGeometry args={[1.76, 0.044, 0.044]} />
      </mesh>
      {/* Under-desk cable management tray */}
      <mesh position={[0.16, -0.31, -0.32]} material={res.darkMat}>
        <boxGeometry args={[1.38, 0.06, 0.14]} />
      </mesh>

      {/* Connected DisplayPort, Power & Mouse Cables */}
      <mesh geometry={res.dpCable} material={res.cableMat} />
      <mesh geometry={res.pwrCable} material={res.cableMat} />
      <mesh geometry={res.mouseCable} material={res.cableMat} />

      {/* 27-inch Thin-Bezel Professional Monitor */}
      <group position={[-0.16, deskY + 0.026, -0.10]} name="computer-monitor">
        {/* Weighted low-profile base + riser */}
        <mesh position={[0, 0.012, 0]} castShadow receiveShadow material={res.steelMat}>
          <boxGeometry args={[0.44, 0.024, 0.25]} />
        </mesh>
        <mesh position={[0, 0.25, -0.065]} castShadow material={res.steelMat}>
          <boxGeometry args={[0.084, 0.46, 0.046]} />
        </mesh>
        <mesh position={[0, 0.56, -0.036]} material={res.darkMat}>
          <boxGeometry args={[0.24, 0.20, 0.026]} />
        </mesh>
        {/* Ultra-thin Display Panel */}
        <group position={[0, 0.57, 0]}>
          <mesh castShadow receiveShadow material={res.chassisMat}>
            <boxGeometry args={[1.36, 0.80, 0.046]} />
          </mesh>
          <mesh
            position={[0, 0.004, 0.025]}
            name="monitor-interactive-screen"
            onPointerMove={handleMove}
            onPointerOut={handleOut}
            onClick={handleClick}
          >
            <planeGeometry args={[1.29, 0.725]} />
            <meshBasicMaterial map={texture} toneMapped={false} />
          </mesh>
          {/* Subtle glass reflection overlay (does not intercept clicks) */}
          <mesh position={[0.22, 0.02, 0.027]} rotation={[0, 0, -0.22]} raycast={() => null} material={res.screenSheenMat}>
            <planeGeometry args={[0.42, 0.78]} />
          </mesh>
          <mesh position={[0.55, -0.376, 0.026]}>
            <boxGeometry args={[0.04, 0.01, 0.008]} />
            <meshStandardMaterial ref={chinLedRef} color="#ff2d2d" emissive="#ff2020" emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Detailed Workstation Mid-Tower PC with Front Perf Mesh, Top I/O & 3 Spinning Fans */}
      <group position={[0.78, deskY + 0.026, -0.02]} name="pc-tower">
        {/* Rubber isolation feet */}
        {[[-0.12, 0.01, -0.26], [0.12, 0.01, -0.26], [-0.12, 0.01, 0.26], [0.12, 0.01, 0.26]].map((f, i) => (
          <mesh key={i} position={f as [number, number, number]} material={res.darkMat}>
            <boxGeometry args={[0.06, 0.02, 0.06]} />
          </mesh>
        ))}
        {/* Main brushed-metal tower enclosure */}
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow material={res.chassisMat}>
          <boxGeometry args={[0.34, 0.72, 0.64]} />
        </mesh>
        {/* Front intake chamber: dark backplate, LED glow ring, 3 VISIBLE spinning fans, outer shroud bezel */}
        <mesh position={[0, 0.34, 0.320]} material={res.darkMat}>
          <boxGeometry args={[0.255, 0.54, 0.008]} />
        </mesh>
        <mesh position={[0, 0.34, 0.322]}>
          <planeGeometry args={[0.215, 0.49]} />
          <meshStandardMaterial ref={fanGlowRef} color="#ff2d2d" emissive="#ff2020" emissiveIntensity={1.1} toneMapped={false} />
        </mesh>
        {/* 3 Real Spinning Cooling Fans clearly visible behind slim intake rim */}
        {[0.50, 0.34, 0.18].map((fy, idx) => (
          <group key={fy} position={[0, fy, 0.328]}>
            {/* Outer brushed shroud ring */}
            <mesh material={res.steelMat}>
              <torusGeometry args={[0.068, 0.0085, 8, 22]} />
            </mesh>
            {/* Dark interior back-disc so bright blades read crisp */}
            <mesh position={[0, 0, -0.004]} material={res.darkMat}>
              <circleGeometry args={[0.062, 18]} />
            </mesh>
            {/* Spinning hub + 6 angled bright metallic blades */}
            <group
              ref={(el) => {
                fanRefs.current[idx] = el;
              }}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]} material={res.steelMat}>
                <cylinderGeometry args={[0.019, 0.019, 0.012, 12]} />
              </mesh>
              {[0, 1, 2, 3, 4, 5].map((b) => (
                <mesh
                  key={b}
                  rotation={[0, 0, (b * Math.PI) / 3]}
                  material={res.fanBladeMat}
                >
                  <boxGeometry args={[0.02, 0.118, 0.007]} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
        {/* Slim front frame rails + clear glass intake window */}
        {[-0.132, 0.132].map((fx) => (
          <mesh key={fx} position={[fx, 0.34, 0.330]} material={res.steelMat}>
            <boxGeometry args={[0.016, 0.54, 0.016]} />
          </mesh>
        ))}
        <mesh position={[0, 0.34, 0.336]} material={res.glassMat}>
          <planeGeometry args={[0.248, 0.53]} />
        </mesh>
        {/* Side tempered glass accent pane */}
        <mesh position={[-0.172, 0.38, 0]} rotation={[0, -Math.PI / 2, 0]} material={res.glassMat}>
          <planeGeometry args={[0.52, 0.56]} />
        </mesh>
        {/* Front Top I/O Panel: 2x USB-A blue ports, 1x USB-C, power button & HDD LED */}
        <mesh position={[-0.08, 0.695, 0.324]} material={res.usbBlueMat}>
          <boxGeometry args={[0.028, 0.012, 0.008]} />
        </mesh>
        <mesh position={[-0.04, 0.695, 0.324]} material={res.usbBlueMat}>
          <boxGeometry args={[0.028, 0.012, 0.008]} />
        </mesh>
        <mesh position={[0.00, 0.695, 0.324]} material={res.steelMat}>
          <boxGeometry args={[0.022, 0.008, 0.008]} />
        </mesh>
        <mesh position={[0.08, 0.695, 0.324]}>
          <boxGeometry args={[0.036, 0.014, 0.01]} />
          <meshStandardMaterial ref={pwrLedRef} color="#ff2d2d" emissive="#ff2020" emissiveIntensity={2.5} toneMapped={false} />
        </mesh>
        <mesh position={[0.12, 0.695, 0.324]}>
          <boxGeometry args={[0.016, 0.012, 0.01]} />
          <meshStandardMaterial ref={hddLedRef} color="#ff2d2d" emissive="#ff2020" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
      </group>

      {/* Wide Stitched Extended Mouse Pad (keyboard left-center + standard RIGHT-hand mouse) */}
      <mesh position={[0.04, deskY + 0.028, 0.27]} receiveShadow material={res.padMat}>
        <boxGeometry args={[1.06, 0.005, 0.34]} />
      </mesh>

      {/* Full-Size Illuminated Mechanical Keyboard (InstancedMesh keycaps) */}
      <group position={[-0.08, deskY + 0.042, 0.27]}>
        <mesh castShadow receiveShadow material={res.chassisMat}>
          <boxGeometry args={[0.66, 0.024, 0.21]} />
        </mesh>
        {/* Subtle backlight deck visible between keys */}
        <mesh position={[0, 0.013, 0]}>
          <boxGeometry args={[0.62, 0.003, 0.175]} />
          <meshStandardMaterial ref={kbBacklightRef} color="#ff2d2d" emissive="#ff2020" emissiveIntensity={0.65} toneMapped={false} />
        </mesh>
        <instancedMesh ref={keycapsRef} args={[undefined, undefined, res.keyTransforms.length]} material={res.keycapMat}>
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      </group>

      {/* Ergonomic Sculpted Mouse synced directly to 2-bone IK right hand & monitor cursor */}
      <group ref={mouseRef} position={[MOUSE_DESK_LOCAL[0], MOUSE_DESK_LOCAL[1], MOUSE_DESK_LOCAL[2]]} name="workstation-mouse">
        <mesh castShadow receiveShadow material={res.chassisMat}>
          <boxGeometry args={[0.092, 0.032, 0.142]} />
        </mesh>
        <mesh position={[0, 0.017, -0.028]} rotation={[0, 0, Math.PI / 2]} material={res.steelMat}>
          <cylinderGeometry args={[0.009, 0.009, 0.014, 10]} />
        </mesh>
      </group>
    </group>
  );
}
