"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { BOOT_MESSAGES, RESTART_TIMELINE, type IntroPhase } from "../controller";
import type { LiveSceneState } from "./ServerRack3D";

interface DesktopComputer3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  phase: IntroPhase;
  visibleBootCount: number;
  restartElapsedMs: number;
  restartLocked: boolean;
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
  onRestartClick: () => void;
}

const BTN_UV = {
  minX: 0.31,
  maxX: 0.69,
  minY: 0.24,
  maxY: 0.38,
};

const COLOR_RED = new THREE.Color("#ff3030");
const COLOR_AMBER = new THREE.Color("#ffb020");
const COLOR_GREEN = new THREE.Color("#22e578");
const COLOR_OFF = new THREE.Color("#0d1117");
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
  ctx.fillStyle = "rgba(255,255,255,0.024)";
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
}

function drawMonitorCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: IntroPhase,
  hovered: boolean,
  bootCount: number,
  restartElapsedMs: number,
) {
  // Completely dark glossy off screen during late shutdown & power_off
  if (phase === "power_off" || (phase === "shutdown" && restartElapsedMs >= 980)) {
    ctx.fillStyle = "#030406";
    ctx.fillRect(0, 0, w, h);
    // Subtle power-down CRT collapse flash right around 980-1180ms
    if (phase === "shutdown" && restartElapsedMs >= 980 && restartElapsedMs < 1180) {
      const k = 1 - (restartElapsedMs - 980) / 200;
      ctx.fillStyle = `rgba(255,100,100,${(k * 0.75).toFixed(3)})`;
      ctx.fillRect(w * 0.08, h * 0.5 - 3, w * 0.84, 6);
    }
    return;
  }

  // Background per state
  ctx.fillStyle =
    phase === "online" || phase === "scene_fade" || phase === "booting"
      ? "#030706"
      : "#060305";
  ctx.fillRect(0, 0, w, h);

  if (phase === "shutdown") {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, w * 0.55);
    grad.addColorStop(0, "rgba(255,130,40,0.18)");
    grad.addColorStop(1, "rgba(3,5,7,0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawScanlines(ctx, w, h);

    ctx.strokeStyle = "rgba(255,140,60,0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 58px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#ff9d42";
    ctx.shadowColor = "rgba(255,140,50,0.65)";
    ctx.shadowBlur = 18;
    ctx.fillText("SHUTTING DOWN", w / 2, h * 0.44);
    ctx.shadowBlur = 0;

    // Power-down bar
    const p = Math.min(1, restartElapsedMs / 940);
    ctx.strokeStyle = "rgba(255,140,60,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.25, h * 0.58, w * 0.5, 18);
    ctx.fillStyle = "#ff8533";
    ctx.fillRect(w * 0.25 + 3, h * 0.58 + 3, Math.max(0, (w * 0.5 - 6) * (1 - p)), 12);

    ctx.font = "500 20px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#a5adb8";
    ctx.fillText("Halting services and powering off rack...", w / 2, h * 0.69);
    return;
  }

  if (phase === "booting") {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, 24, w * 0.5, h * 0.48, w * 0.65);
    grad.addColorStop(0, "rgba(34,229,120,0.12)");
    grad.addColorStop(1, "rgba(3,6,5,0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawScanlines(ctx, w, h);

    ctx.strokeStyle = "rgba(34,229,120,0.42)";
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    ctx.fillStyle = "#22e578";
    ctx.font = "600 20px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("BOOT SEQUENCE // INITIALIZING SERVICES", 48, 60);

    ctx.strokeStyle = "rgba(34,229,120,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(44, 86);
    ctx.lineTo(w - 44, 86);
    ctx.stroke();

    const list = BOOT_MESSAGES.slice(0, Math.max(0, bootCount));
    ctx.font = "500 24px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    list.forEach((msg, idx) => {
      const y = 132 + idx * 46;
      ctx.fillStyle = "#22e578";
      ctx.fillText("[ OK ]", 54, y);
      ctx.fillStyle = "#e6ebf0";
      ctx.fillText(msg.text.replace("[ OK ] ", ""), 168, y);
    });

    // Bottom boot progress track
    const p = Math.min(
      1,
      Math.max(
        0,
        (restartElapsedMs - RESTART_TIMELINE.POWER_OFF_END_MS) /
          (RESTART_TIMELINE.BOOT_END_MS - RESTART_TIMELINE.POWER_OFF_END_MS),
      ),
    );
    ctx.fillStyle = "rgba(34,229,120,0.16)";
    ctx.fillRect(48, h - 54, w - 96, 10);
    ctx.fillStyle = "#22e578";
    ctx.fillRect(48, h - 54, (w - 96) * p, 10);
    return;
  }

  if (phase === "online" || phase === "scene_fade") {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 24, w * 0.5, h * 0.45, w * 0.62);
    grad.addColorStop(0, "rgba(34,229,120,0.22)");
    grad.addColorStop(0.55, "rgba(10,55,34,0.12)");
    grad.addColorStop(1, "rgba(3,5,7,0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawScanlines(ctx, w, h);

    ctx.strokeStyle = "rgba(34,229,120,0.58)";
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    // Header
    ctx.fillStyle = "#22e578";
    ctx.beginPath();
    ctx.arc(54, 62, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "600 21px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "rgba(130,245,180,0.92)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("NODE_CONSOLE // READY", 76, 62);
    ctx.textAlign = "right";
    ctx.fillStyle = "#22e578";
    ctx.fillText("LINK: UP", w - 48, 62);

    ctx.strokeStyle = "rgba(34,229,120,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 92);
    ctx.lineTo(w - 42, 92);
    ctx.stroke();

    // Main online confirmation
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(34,229,120,0.75)";
    ctx.shadowBlur = 24;
    ctx.font = "700 68px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#22e578";
    ctx.fillText("SYSTEM ONLINE", w / 2, 240);

    ctx.shadowBlur = 0;
    ctx.font = "600 30px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#e6ebf0";
    ctx.fillText("CONNECTION ESTABLISHED", w / 2, 316);

    // Healthy status badge
    ctx.fillStyle = "rgba(34,229,120,0.14)";
    ctx.strokeStyle = "rgba(34,229,120,0.65)";
    ctx.lineWidth = 2;
    ctx.fillRect(w * 0.31, 366, w * 0.38, 52);
    ctx.strokeRect(w * 0.31, 366, w * 0.38, 52);
    ctx.font = "600 22px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#4ff598";
    ctx.fillText("ALL SERVICES NOMINAL", w / 2, 393);

    // Footer
    ctx.strokeStyle = "rgba(34,229,120,0.24)";
    ctx.beginPath();
    ctx.moveTo(42, h - 68);
    ctx.lineTo(w - 42, h - 68);
    ctx.stroke();
    ctx.font = "500 18px 'JetBrains Mono', ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#7f998b";
    ctx.textAlign = "left";
    ctx.fillText("ERR: NONE", 48, h - 44);
    ctx.textAlign = "right";
    ctx.fillText("STATUS: HEALTHY", w - 48, h - 44);
    return;
  }

  // Default Phase 02 failure screen (error_404 / server_scene)
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 24, w * 0.5, h * 0.44, w * 0.6);
  grad.addColorStop(0, hovered ? "rgba(255,48,48,0.28)" : "rgba(255,48,48,0.18)");
  grad.addColorStop(0.55, "rgba(120,16,18,0.08)");
  grad.addColorStop(1, "rgba(3,5,7,0.95)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  drawScanlines(ctx, w, h);

  ctx.strokeStyle = "rgba(255,48,48,0.52)";
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  ctx.fillStyle = "#ff3030";
  ctx.beginPath();
  ctx.arc(54, 62, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "600 21px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "rgba(255,140,140,0.88)";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("NODE_CONSOLE // FAULT", 76, 62);
  ctx.textAlign = "right";
  ctx.fillStyle = "#7e8794";
  ctx.fillText("LINK: DOWN", w - 48, 62);

  ctx.strokeStyle = "rgba(255,48,48,0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 92);
  ctx.lineTo(w - 42, 92);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(255,48,48,0.75)";
  ctx.shadowBlur = 22;
  ctx.font = "700 68px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#ff3030";
  ctx.fillText("SYSTEM FAILURE", w / 2, 198);

  ctx.shadowBlur = 0;
  ctx.font = "600 32px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#e6ebf0";
  ctx.fillText("SERVER OFFLINE", w / 2, 266);

  const bx = BTN_UV.minX * w;
  const bw = (BTN_UV.maxX - BTN_UV.minX) * w;
  const by = (1 - BTN_UV.maxY) * h;
  const bh = (BTN_UV.maxY - BTN_UV.minY) * h;

  ctx.save();
  ctx.fillStyle = hovered ? "#ff3030" : "rgba(255,48,48,0.14)";
  ctx.strokeStyle = hovered ? "#ff8080" : "#ff3030";
  ctx.lineWidth = hovered ? 4 : 3;
  if (hovered) {
    ctx.shadowColor = "rgba(255,48,48,0.85)";
    ctx.shadowBlur = 28;
  }
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeRect(bx, by, bw, bh);
  ctx.restore();

  ctx.font = "700 30px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = hovered ? "#030507" : "#ff5a5a";
  ctx.fillText("[ RESTART ]", w / 2, by + bh / 2 + 1);

  ctx.strokeStyle = "rgba(255,48,48,0.24)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, h - 68);
  ctx.lineTo(w - 42, h - 68);
  ctx.stroke();

  ctx.font = "500 18px 'JetBrains Mono', ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#7a828d";
  ctx.textAlign = "left";
  ctx.fillText("ERR: 404", 48, h - 44);
  ctx.textAlign = "right";
  ctx.fillText("ACTION: MANUAL", w - 48, h - 44);
}

export default function DesktopComputer3D({
  position = [1.02, 0, 0.22],
  rotation = [0, -0.32, 0],
  phase,
  visibleBootCount,
  restartElapsedMs,
  restartLocked,
  sceneStateRef,
  onRestartClick,
}: DesktopComputer3DProps) {
  const [hovered, setHovered] = useState(false);
  const pwrLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const hddLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const stripRef = useRef<THREE.MeshStandardMaterial>(null);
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

  // Quantize canvas redraws so low-end / mobile GPUs stay silky smooth.
  const canvasStep =
    phase === "shutdown"
      ? restartElapsedMs >= 1_180
        ? 20
        : restartElapsedMs >= 980
          ? 19
          : Math.floor(restartElapsedMs / 90)
      : phase === "booting"
        ? visibleBootCount * 10 + Math.floor((restartElapsedMs - RESTART_TIMELINE.POWER_OFF_END_MS) / 280)
        : 0;

  useEffect(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawMonitorCanvas(
      ctx,
      canvas.width,
      canvas.height,
      phase,
      hovered && !restartLocked,
      visibleBootCount,
      restartElapsedMs,
    );
    texture.needsUpdate = true;
  }, [canvas, texture, phase, hovered, restartLocked, visibleBootCount, canvasStep]);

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

  const materials = useMemo(
    () => ({
      deskTop: new THREE.MeshStandardMaterial({ color: "#151b24", metalness: 0.42, roughness: 0.52 }),
      steel: new THREE.MeshStandardMaterial({ color: "#222a35", metalness: 0.82, roughness: 0.34 }),
      chassis: new THREE.MeshStandardMaterial({ color: "#161c24", metalness: 0.74, roughness: 0.38 }),
      keycap: new THREE.MeshStandardMaterial({ color: "#242c38", metalness: 0.25, roughness: 0.62 }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      for (const mat of Object.values(materials)) mat.dispose();
    };
  }, [materials]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const { phase: livePhase, restartElapsedMs: liveMs } = sceneStateRef.current;

    const applyLed = (mat: THREE.MeshStandardMaterial | null, c: THREE.Color, intensity: number) => {
      if (!mat) return;
      mat.color.copy(c);
      mat.emissive.copy(c);
      mat.emissiveIntensity = intensity;
    };

    if (livePhase === "error_404" || livePhase === "server_scene") {
      applyLed(pwrLedRef.current, COLOR_RED, 2.7);
      applyLed(hddLedRef.current, COLOR_RED, Math.sin(t * 6.4) > 0.2 ? 2.8 : 0.35);
      applyLed(stripRef.current, COLOR_RED, 0.85);
      applyLed(chinLedRef.current, COLOR_RED, 2.5);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_RED);
        screenGlowRef.current.intensity = (hovered ? 1.45 : 0.95) + Math.sin(t * 2.1) * 0.1;
      }
    } else if (livePhase === "shutdown") {
      const k = THREE.MathUtils.clamp(1 - liveMs / 1_100, 0, 1);
      applyLed(pwrLedRef.current, COLOR_RED, k * 2.4);
      applyLed(hddLedRef.current, COLOR_RED, k > 0.2 ? k * 2.0 : 0);
      applyLed(stripRef.current, COLOR_RED, k * 0.75);
      applyLed(chinLedRef.current, COLOR_AMBER, k * 2.0);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_AMBER);
        screenGlowRef.current.intensity = k * 0.9;
      }
    } else if (livePhase === "power_off") {
      applyLed(pwrLedRef.current, COLOR_OFF, 0);
      applyLed(hddLedRef.current, COLOR_OFF, 0);
      applyLed(stripRef.current, COLOR_OFF, 0);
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
      applyLed(pwrLedRef.current, TMP_COLOR, 2.3);
      applyLed(hddLedRef.current, TMP_COLOR, Math.sin(t * 14) > 0 ? 2.6 : 0.45);
      applyLed(stripRef.current, TMP_COLOR, 0.45 + p * 0.5);
      applyLed(chinLedRef.current, TMP_COLOR, 2.2);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_GREEN);
        screenGlowRef.current.intensity = 0.45 + p * 0.75;
      }
    } else {
      applyLed(pwrLedRef.current, COLOR_GREEN, 2.4);
      applyLed(hddLedRef.current, COLOR_GREEN, Math.sin(t * 5.2) > 0.35 ? 2.3 : 0.5);
      applyLed(stripRef.current, COLOR_GREEN, 0.75);
      applyLed(chinLedRef.current, COLOR_GREEN, 2.3);
      if (screenGlowRef.current) {
        screenGlowRef.current.color.copy(COLOR_GREEN);
        screenGlowRef.current.intensity = 1.05 + Math.sin(t * 1.6) * 0.08;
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
      {/* Technician Desk */}
      <mesh position={[0.14, deskY, 0.02]} castShadow receiveShadow material={materials.deskTop}>
        <boxGeometry args={[1.92, 0.055, 0.88]} />
      </mesh>
      <mesh position={[0.14, deskY, 0.462]} material={materials.steel}>
        <boxGeometry args={[1.92, 0.045, 0.014]} />
      </mesh>
      {[
        [-0.74, -0.79, -0.34],
        [1.02, -0.79, -0.34],
        [-0.74, -0.79, 0.38],
        [1.02, -0.79, 0.38],
      ].map((leg, i) => (
        <mesh key={i} position={leg as [number, number, number]} castShadow receiveShadow material={materials.steel}>
          <boxGeometry args={[0.055, 1.12, 0.055]} />
        </mesh>
      ))}
      <mesh position={[0.14, -1.04, -0.34]} material={materials.steel}>
        <boxGeometry args={[1.72, 0.04, 0.04]} />
      </mesh>

      {/* 3D Widescreen Monitor */}
      <group position={[-0.14, deskY + 0.028, -0.10]} name="computer-monitor">
        <mesh position={[0, 0.012, 0]} castShadow receiveShadow material={materials.steel}>
          <boxGeometry args={[0.42, 0.024, 0.25]} />
        </mesh>
        <mesh position={[0, 0.24, -0.06]} castShadow material={materials.steel}>
          <boxGeometry args={[0.08, 0.44, 0.048]} />
        </mesh>
        <group position={[0, 0.57, 0]}>
          <mesh castShadow receiveShadow material={materials.chassis}>
            <boxGeometry args={[1.34, 0.79, 0.052]} />
          </mesh>
          <mesh
            position={[0, 0.005, 0.028]}
            name="monitor-interactive-screen"
            onPointerMove={handleMove}
            onPointerOut={handleOut}
            onClick={handleClick}
          >
            <planeGeometry args={[1.25, 0.703]} />
            <meshBasicMaterial map={texture} toneMapped={false} />
          </mesh>
          <mesh position={[0.53, -0.368, 0.029]}>
            <boxGeometry args={[0.036, 0.009, 0.006]} />
            <meshStandardMaterial ref={chinLedRef} color="#ff3030" emissive="#ff2020" emissiveIntensity={2.5} toneMapped={false} />
          </mesh>
          <pointLight
            ref={screenGlowRef}
            position={[0, -0.22, 0.65]}
            color="#ff3030"
            intensity={0.95}
            distance={2.8}
            decay={2}
          />
        </group>
      </group>

      {/* Mid-Tower PC Chassis */}
      <group position={[0.78, deskY + 0.028, -0.02]} name="pc-tower">
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow material={materials.chassis}>
          <boxGeometry args={[0.32, 0.72, 0.64]} />
        </mesh>
        <mesh position={[0, 0.34, 0.322]}>
          <boxGeometry args={[0.24, 0.52, 0.012]} />
          <meshStandardMaterial color="#0b0f14" metalness={0.5} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.34, 0.319]}>
          <planeGeometry args={[0.18, 0.40]} />
          <meshStandardMaterial ref={stripRef} color="#ff2a2a" emissive="#ff1e1e" emissiveIntensity={0.85} toneMapped={false} />
        </mesh>
        <mesh position={[-0.08, 0.66, 0.326]}>
          <boxGeometry args={[0.03, 0.011, 0.008]} />
          <meshStandardMaterial ref={pwrLedRef} color="#ff3030" emissive="#ff2020" emissiveIntensity={2.7} toneMapped={false} />
        </mesh>
        <mesh position={[-0.03, 0.66, 0.326]}>
          <boxGeometry args={[0.02, 0.011, 0.008]} />
          <meshStandardMaterial ref={hddLedRef} color="#ff3030" emissive="#ff2020" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
      </group>

      {/* Keyboard & Mouse */}
      <group position={[-0.14, deskY + 0.044, 0.28]}>
        <mesh castShadow receiveShadow material={materials.chassis}>
          <boxGeometry args={[0.64, 0.028, 0.20]} />
        </mesh>
        {[-0.055, -0.02, 0.015, 0.05].map((rz) => (
          <mesh key={rz} position={[0, 0.018, rz]} material={materials.keycap}>
            <boxGeometry args={[0.58, 0.012, 0.024]} />
          </mesh>
        ))}
      </group>
      <mesh position={[0.32, deskY + 0.046, 0.29]} castShadow receiveShadow material={materials.chassis}>
        <boxGeometry args={[0.085, 0.034, 0.135]} />
      </mesh>
    </group>
  );
}
