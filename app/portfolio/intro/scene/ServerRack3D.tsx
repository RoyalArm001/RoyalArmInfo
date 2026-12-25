"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RESTART_TIMELINE, type IntroPhase } from "../controller";
import LedBank3D, { type LedInstanceSpec } from "./LedBank3D";
import {
  createBrushedMetalTexture,
  createPerfMeshTexture,
  createRackRailTexture,
} from "./textures";

export interface LiveSceneState {
  phase: IntroPhase;
  restartElapsedMs: number;
}

const COLOR_RED = new THREE.Color("#ff2d2d");
const COLOR_AMBER = new THREE.Color("#ffb020");
const COLOR_GREEN = new THREE.Color("#22e578");
const TMP_COLOR = new THREE.Color();

function hashUnit(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function makeCableGeo(
  start: [number, number, number],
  end: [number, number, number],
  sagZ: number,
  radius = 0.0085,
) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(start[0], start[1], start[2]),
    new THREE.Vector3(start[0] + dx * 0.14, start[1] + dy * 0.12, start[2] + sagZ * 0.85),
    new THREE.Vector3(start[0] + dx * 0.55, start[1] + dy * 0.55, Math.max(start[2], end[2]) + sagZ),
    new THREE.Vector3(start[0] + dx * 0.88, end[1] + 0.015, end[2] + sagZ * 0.65),
    new THREE.Vector3(end[0], end[1], end[2]),
  ]);
  return new THREE.TubeGeometry(c, 16, radius, 6, false);
}

export default function ServerRack3D({
  position = [-0.86, 0, -0.18],
  rotation = [0, 0.28, 0],
  compact = false,
  sceneStateRef,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  compact?: boolean;
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
}) {
  const faultLightRef = useRef<THREE.PointLight>(null);
  const screwsRef = useRef<THREE.InstancedMesh>(null);
  const jacksRef = useRef<THREE.InstancedMesh>(null);

  const rackW = 1.08;
  const rackH = 2.74;
  const rackD = 0.88;
  const faceZ = rackD / 2 - 0.04; // 0.40

  const data = useMemo(() => {
    const brushedFrame = createBrushedMetalTexture("#171e28", 0.07);
    const brushedBezel = createBrushedMetalTexture("#222b38", 0.085);
    const perfTex = createPerfMeshTexture("#181f2b", "#06090f", 6, 2);
    const caddyPerfTex = createPerfMeshTexture("#263142", "#0b1018", 3, 2);
    const railTex = createRackRailTexture();

    const frameMat = new THREE.MeshStandardMaterial({
      map: brushedFrame,
      metalness: 0.78,
      roughness: 0.36,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      color: "#1b2430",
      metalness: 0.68,
      roughness: 0.44,
    });
    const bezelMat = new THREE.MeshStandardMaterial({
      map: brushedBezel,
      metalness: 0.7,
      roughness: 0.34,
    });
    const latchMat = new THREE.MeshStandardMaterial({
      color: "#5b697c",
      metalness: 0.86,
      roughness: 0.24,
    });
    const perfMat = new THREE.MeshStandardMaterial({
      map: perfTex,
      metalness: 0.56,
      roughness: 0.54,
    });
    const caddyMat = new THREE.MeshStandardMaterial({
      map: caddyPerfTex,
      metalness: 0.55,
      roughness: 0.48,
    });
    const ventMat = new THREE.MeshStandardMaterial({
      color: "#0b0f16",
      metalness: 0.42,
      roughness: 0.72,
    });
    const railMat = new THREE.MeshStandardMaterial({
      map: railTex,
      metalness: 0.76,
      roughness: 0.32,
    });
    const screwMat = new THREE.MeshStandardMaterial({
      color: "#a8b8cd",
      metalness: 0.92,
      roughness: 0.22,
    });
    const jackMat = new THREE.MeshStandardMaterial({
      color: "#090d12",
      metalness: 0.35,
      roughness: 0.65,
    });
    const sfpMat = new THREE.MeshStandardMaterial({
      color: "#38a3b8",
      metalness: 0.5,
      roughness: 0.32,
    });
    const pwrBtnMat = new THREE.MeshStandardMaterial({
      color: "#7f92aa",
      metalness: 0.88,
      roughness: 0.22,
    });
    const badgeMat = new THREE.MeshStandardMaterial({
      color: "#293545",
      metalness: 0.6,
      roughness: 0.38,
    });

    // Exact RJ45 port coordinates on both 24-port switches and patch panels
    const swPortX = (i: number) => -0.355 + i * 0.044;
    const swPortCount = 12; // 12 upper + 12 lower = 24 ports per switch!

    const jackPositions: [number, number, number][] = [];
    for (const sy of [1.15, 0.85]) {
      for (let row = 0; row < 2; row++) {
        const py = sy + (row === 0 ? 0.018 : -0.018);
        for (let i = 0; i < swPortCount; i++) {
          jackPositions.push([swPortX(i), py, faceZ + 0.022]);
        }
      }
    }
    for (const ppY of [1.00, 0.70]) {
      for (let i = 0; i < 16; i++) {
        const px = -0.365 + i * 0.048;
        jackPositions.push([px, ppY, faceZ + 0.022]);
      }
    }

    // Mounting screw coordinates along left & right 42U rails
    const screwPositions: [number, number, number][] = [];
    for (const unitY of [
      1.30, 1.18, 1.12, 1.00, 0.88, 0.82, 0.70, 0.56, 0.42, 0.30, 0.16, 0.04,
      -0.10, -0.22, -0.36, -0.48, -0.62, -0.82, -0.97, -1.14,
    ]) {
      screwPositions.push([-0.465, unitY, faceZ + 0.023]);
      screwPositions.push([0.465, unitY, faceZ + 0.023]);
    }

    // Curved Ethernet & Fiber patch cables with molded RJ45/SFP plugs anchored at REAL port coords
    const cableDefs: {
      start: [number, number, number];
      end: [number, number, number];
      sagZ: number;
      color: string;
      radius?: number;
      isFiber?: boolean;
    }[] = [
      // Blue Cat6 jumpers: Switch 1 <-> Patch Panel 1
      { start: [swPortX(0), 1.132, faceZ + 0.032], end: [-0.365 + 0 * 0.048, 1.00, faceZ + 0.032], sagZ: 0.095, color: "#2878d9" },
      { start: [swPortX(1), 1.132, faceZ + 0.032], end: [-0.365 + 1 * 0.048, 1.00, faceZ + 0.032], sagZ: 0.11, color: "#2878d9" },
      { start: [swPortX(3), 1.168, faceZ + 0.032], end: [-0.365 + 3 * 0.048, 1.00, faceZ + 0.032], sagZ: 0.125, color: "#2878d9" },
      { start: [swPortX(5), 1.132, faceZ + 0.032], end: [-0.365 + 5 * 0.048, 1.00, faceZ + 0.032], sagZ: 0.10, color: "#e0ab24" },
      { start: [swPortX(6), 1.168, faceZ + 0.032], end: [-0.365 + 6 * 0.048, 1.00, faceZ + 0.032], sagZ: 0.12, color: "#d63c3c" },
      { start: [swPortX(8), 1.132, faceZ + 0.032], end: [-0.365 + 8 * 0.048, 1.00, faceZ + 0.032], sagZ: 0.105, color: "#1d2430" },
      { start: [swPortX(10), 1.132, faceZ + 0.032], end: [-0.365 + 10 * 0.048, 1.00, faceZ + 0.032], sagZ: 0.115, color: "#2878d9" },
      // Switch 2 <-> Patch Panel 2
      { start: [swPortX(1), 0.832, faceZ + 0.032], end: [-0.365 + 1 * 0.048, 0.70, faceZ + 0.032], sagZ: 0.095, color: "#e0ab24" },
      { start: [swPortX(2), 0.832, faceZ + 0.032], end: [-0.365 + 2 * 0.048, 0.70, faceZ + 0.032], sagZ: 0.11, color: "#2878d9" },
      { start: [swPortX(4), 0.868, faceZ + 0.032], end: [-0.365 + 4 * 0.048, 0.70, faceZ + 0.032], sagZ: 0.125, color: "#d63c3c" },
      { start: [swPortX(7), 0.832, faceZ + 0.032], end: [-0.365 + 7 * 0.048, 0.70, faceZ + 0.032], sagZ: 0.10, color: "#1d2430" },
      { start: [swPortX(9), 0.868, faceZ + 0.032], end: [-0.365 + 9 * 0.048, 0.70, faceZ + 0.032], sagZ: 0.12, color: "#e0ab24" },
      // Aqua LC/LC Fiber optic uplink between SFP+ cages on SW1 & SW2 routed via right D-ring
      { start: [0.275, 1.15, faceZ + 0.034], end: [0.275, 0.85, faceZ + 0.034], sagZ: 0.095, color: "#2bc6dc", radius: 0.006, isFiber: true },
      { start: [0.335, 1.15, faceZ + 0.034], end: [0.43, 0.36, faceZ + 0.005], sagZ: 0.11, color: "#2bc6dc", radius: 0.006, isFiber: true },
      // Side trunk drops routed neatly into right D-ring organizers to servers & NAS
      { start: [-0.365 + 14 * 0.048, 1.00, faceZ + 0.032], end: [0.422, 0.10, faceZ + 0.008], sagZ: 0.068, color: "#2878d9" },
      { start: [-0.365 + 13 * 0.048, 0.70, faceZ + 0.032], end: [0.422, -0.16, faceZ + 0.008], sagZ: 0.072, color: "#d63c3c" },
      { start: [-0.365 + 15 * 0.048, 0.70, faceZ + 0.032], end: [0.422, -0.72, faceZ + 0.008], sagZ: 0.076, color: "#e0ab24" },
    ];

    const cableEntries = cableDefs.map((d) => ({
      ...d,
      geo: makeCableGeo(d.start, d.end, d.sagZ, d.radius ?? 0.0082),
      mat: new THREE.MeshStandardMaterial({
        color: d.color,
        roughness: d.isFiber ? 0.35 : 0.52,
        metalness: d.isFiber ? 0.25 : 0.14,
      }),
    }));

    // Build GPU-animated LED specs (300–1200ms intervals => freq 0.83..3.33 Hz!)
    const rawLeds: Omit<LedInstanceSpec, "shutdownOrder" | "bootOrder">[] = [];
    let seed = 7;

    // 1U PDU power bar
    rawLeds.push({
      position: [0.34, 1.30, faceZ + 0.03],
      scale: [0.11, 0.022, 0.012],
      phase: hashUnit(seed++) * 6.28,
      freq: 1.05,
      burst: hashUnit(seed++),
      isPsu: 1,
    });

    // 2x 24-port Managed Switches
    for (const sy of [1.15, 0.85]) {
      const count = compact ? 10 : 12;
      for (let i = 0; i < count; i++) {
        rawLeds.push({
          position: [swPortX(i), sy + 0.042, faceZ + 0.029],
          scale: [0.018, 0.012, 0.01],
          phase: hashUnit(seed++) * Math.PI * 2,
          freq: 0.85 + hashUnit(seed++) * 2.45, // 300–1176ms
          burst: hashUnit(seed++),
        });
      }
      // SFP+ link LEDs
      for (const fx of [0.275, 0.335]) {
        rawLeds.push({
          position: [fx, sy + 0.042, faceZ + 0.029],
          scale: [0.018, 0.012, 0.01],
          phase: hashUnit(seed++) * Math.PI * 2,
          freq: 1.1 + hashUnit(seed++) * 2.2,
          burst: hashUnit(seed++),
        });
      }
      // Switch fault bar
      rawLeds.push({
        position: [0.39, sy + 0.01, faceZ + 0.03],
        scale: [0.032, 0.018, 0.012],
        phase: hashUnit(seed++) * 6.28,
        freq: 1.2 + hashUnit(seed++) * 1.6,
        burst: hashUnit(seed++),
      });
    }

    // 4x 2U Enterprise Servers (8 drive bays each + power/health indicators)
    for (const ry of [0.36, 0.10, -0.16, -0.42]) {
      const bays = compact ? 6 : 8;
      for (let b = 0; b < bays; b++) {
        const bx = -0.35 + b * (compact ? 0.105 : 0.078);
        rawLeds.push({
          position: [bx, ry + 0.056, faceZ + 0.031],
          scale: [0.016, 0.014, 0.012],
          phase: hashUnit(seed++) * Math.PI * 2,
          freq: 0.9 + hashUnit(seed++) * 2.4,
          burst: hashUnit(seed++),
        });
      }
      // Power indicator (boots early)
      rawLeds.push({
        position: [0.34, ry + 0.048, faceZ + 0.032],
        scale: [0.028, 0.016, 0.012],
        phase: hashUnit(seed++) * 6.28,
        freq: 0.9,
        burst: 0.2,
        isPsu: 1,
      });
      // Alert/Status LED strip
      rawLeds.push({
        position: [0.34, ry - 0.024, faceZ + 0.032],
        scale: [0.052, 0.015, 0.012],
        phase: hashUnit(seed++) * 6.28,
        freq: 1.45 + hashUnit(seed++) * 1.75,
        burst: hashUnit(seed++),
      });
    }

    // 3U RAID NAS Storage (10 bays + status LED bar)
    const nasCount = compact ? 6 : 10;
    for (let c = 0; c < nasCount; c++) {
      const cx = -0.36 + c * (compact ? 0.105 : 0.062);
      rawLeds.push({
        position: [cx, -0.62, faceZ + 0.032],
        scale: [0.016, 0.022, 0.012],
        phase: hashUnit(seed++) * Math.PI * 2,
        freq: 0.85 + hashUnit(seed++) * 2.45,
        burst: hashUnit(seed++),
      });
    }
    rawLeds.push({
      position: [0.34, -0.72, faceZ + 0.033],
      scale: [0.068, 0.024, 0.014],
      phase: 0.6,
      freq: 1.65,
      burst: 0.7,
    });

    // 2x 2U Enterprise UPS modules (PSU indicators illuminate FIRST on boot!)
    for (const uy of [-0.97, -1.14]) {
      rawLeds.push({
        position: [0.29, uy, faceZ + 0.032],
        scale: [0.16, 0.026, 0.014],
        phase: hashUnit(seed++) * 6.28,
        freq: 1.05 + hashUnit(seed++) * 0.9,
        burst: 0.3,
        isPsu: 1,
      });
    }

    const yMin = -1.2;
    const yMax = 1.32;
    const ledSpecs: LedInstanceSpec[] = rawLeds.map((spec, idx) => {
      const yNorm = THREE.MathUtils.clamp((spec.position[1] - yMin) / (yMax - yMin), 0, 1);
      const jitter = (idx % 7) * 0.018;
      return {
        ...spec,
        shutdownOrder: THREE.MathUtils.clamp(1 - yNorm + jitter * 0.5, 0, 1),
        bootOrder: THREE.MathUtils.clamp(yNorm * 0.86 + jitter, 0, 1),
      };
    });

    return {
      brushedFrame,
      brushedBezel,
      perfTex,
      caddyPerfTex,
      railTex,
      frameMat,
      sideMat,
      bezelMat,
      latchMat,
      perfMat,
      caddyMat,
      ventMat,
      railMat,
      screwMat,
      jackMat,
      sfpMat,
      pwrBtnMat,
      badgeMat,
      jackPositions,
      screwPositions,
      cableEntries,
      ledSpecs,
    };
  }, [compact, faceZ]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (screwsRef.current) {
      data.screwPositions.forEach((p, idx) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        screwsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      screwsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (jacksRef.current) {
      data.jackPositions.forEach((p, idx) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        jacksRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      jacksRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [data]);

  useEffect(() => {
    return () => {
      data.brushedFrame.dispose();
      data.brushedBezel.dispose();
      data.perfTex.dispose();
      data.caddyPerfTex.dispose();
      data.railTex.dispose();
      data.frameMat.dispose();
      data.sideMat.dispose();
      data.bezelMat.dispose();
      data.latchMat.dispose();
      data.perfMat.dispose();
      data.caddyMat.dispose();
      data.ventMat.dispose();
      data.railMat.dispose();
      data.screwMat.dispose();
      data.jackMat.dispose();
      data.sfpMat.dispose();
      data.pwrBtnMat.dispose();
      data.badgeMat.dispose();
      data.cableEntries.forEach((c) => {
        c.geo.dispose();
        c.mat.dispose();
      });
    };
  }, [data]);

  useFrame(({ clock }) => {
    const light = faultLightRef.current;
    if (!light) return;
    const t = clock.getElapsedTime();
    const { phase, restartElapsedMs } = sceneStateRef.current;

    if (phase === "error_404" || phase === "server_scene") {
      light.color.copy(COLOR_RED);
      light.intensity = 1.15 + Math.sin(t * 4.2) * 0.25 + (Math.sin(t * 9.1) > 0.5 ? 0.22 : 0);
    } else if (phase === "shutdown") {
      const k = THREE.MathUtils.clamp(1 - restartElapsedMs / 1_250, 0, 1);
      light.color.copy(COLOR_RED);
      light.intensity = k * 1.1;
    } else if (phase === "power_off") {
      light.intensity = 0;
    } else if (phase === "booting") {
      const p = THREE.MathUtils.clamp(
        (restartElapsedMs - RESTART_TIMELINE.POWER_OFF_END_MS) /
          (RESTART_TIMELINE.BOOT_END_MS - RESTART_TIMELINE.POWER_OFF_END_MS),
        0,
        1,
      );
      TMP_COLOR.copy(COLOR_AMBER).lerp(COLOR_GREEN, Math.max(0, (p - 0.32) / 0.68));
      light.color.copy(TMP_COLOR);
      light.intensity = 0.25 + p * 1.05;
    } else {
      light.color.copy(COLOR_GREEN);
      light.intensity = 1.25 + Math.sin(t * 2.6) * 0.16;
    }
  });

  const plugMat = data.latchMat;

  return (
    <group position={position} rotation={rotation} name="enterprise-server-rack">
      {/* Leveling feet grounded flush at y = -1.35 */}
      {[
        [-0.46, -1.32, -0.36],
        [0.46, -1.32, -0.36],
        [-0.46, -1.32, 0.36],
        [0.46, -1.32, 0.36],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow material={data.latchMat}>
          <cylinderGeometry args={[0.044, 0.056, 0.06, 12]} />
        </mesh>
      ))}

      {/* Base plinth & top roof plate */}
      <mesh position={[0, -1.26, 0]} castShadow receiveShadow material={data.frameMat}>
        <boxGeometry args={[rackW + 0.04, 0.06, rackD + 0.04]} />
      </mesh>
      <mesh position={[0, 1.41, 0]} castShadow receiveShadow material={data.frameMat}>
        <boxGeometry args={[rackW + 0.04, 0.08, rackD + 0.04]} />
      </mesh>
      <mesh position={[0, 1.454, -0.04]} material={data.perfMat}>
        <boxGeometry args={[0.78, 0.012, 0.44]} />
      </mesh>

      {/* Rear & side panels */}
      <mesh position={[0, 0.07, -rackD / 2 + 0.02]} castShadow receiveShadow material={data.sideMat}>
        <boxGeometry args={[rackW, rackH - 0.06, 0.04]} />
      </mesh>
      <mesh position={[-rackW / 2 + 0.02, 0.07, 0]} castShadow receiveShadow material={data.sideMat}>
        <boxGeometry args={[0.04, rackH - 0.06, rackD]} />
      </mesh>
      <mesh position={[rackW / 2 - 0.02, 0.07, 0]} castShadow receiveShadow material={data.sideMat}>
        <boxGeometry args={[0.04, rackH - 0.06, rackD]} />
      </mesh>

      {/* 42U Numbered Vertical Mounting Rails */}
      {[-0.465, 0.465].map((rx) => (
        <mesh key={rx} position={[rx, 0.07, faceZ]} castShadow material={data.railMat}>
          <boxGeometry args={[0.055, rackH - 0.14, 0.036]} />
        </mesh>
      ))}

      {/* Vertical D-Ring Cable Organizers */}
      {[1.04, 0.72, 0.36, -0.10, -0.58].map((dy) => (
        <mesh key={dy} position={[0.425, dy, faceZ + 0.045]} material={data.latchMat}>
          <boxGeometry args={[0.022, 0.032, 0.068]} />
        </mesh>
      ))}

      {/* InstancedMesh silver rack screws */}
      <instancedMesh ref={screwsRef} args={[undefined, undefined, data.screwPositions.length]} material={data.screwMat}>
        <cylinderGeometry args={[0.0085, 0.0085, 0.012, 6]} />
      </instancedMesh>

      {/* 1U Metered PDU */}
      <group position={[0, 1.30, 0]}>
        <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={data.frameMat}>
          <boxGeometry args={[0.88, 0.10, rackD - 0.08]} />
        </mesh>
        {[-0.32, -0.22, -0.12, -0.02, 0.08, 0.18].map((ox) => (
          <mesh key={ox} position={[ox, 0, faceZ + 0.022]} material={data.ventMat}>
            <boxGeometry args={[0.064, 0.042, 0.012]} />
          </mesh>
        ))}
      </group>

      {/* 2x 24-Port Managed Network Switches with SFP+ Fiber Cages */}
      {[1.15, 0.85].map((sy, idx) => (
        <group key={sy} position={[0, sy, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={data.bezelMat}>
            <boxGeometry args={[0.88, 0.13, rackD - 0.08]} />
          </mesh>
          {/* Switch silver mounting ears */}
          {[-0.432, 0.432].map((ex) => (
            <mesh key={ex} position={[ex, 0, faceZ + 0.016]} material={data.latchMat}>
              <boxGeometry args={[0.026, 0.118, 0.018]} />
            </mesh>
          ))}
          {/* Metallic port bezel surround */}
          <mesh position={[-0.11, 0, faceZ + 0.018]} material={data.badgeMat}>
            <boxGeometry args={[0.56, 0.078, 0.01]} />
          </mesh>
          {/* 4x SFP+ Fiber cages + aqua duplex transceivers */}
          {[0.25, 0.30, 0.34, 0.39].map((fx, fi) => (
            <group key={fx} position={[fx, 0, faceZ + 0.02]}>
              <mesh material={data.ventMat}>
                <boxGeometry args={[0.032, 0.028, 0.014]} />
              </mesh>
              {(fi === 0 || fi === 2) && (
                <mesh position={[0, 0, 0.008]} material={data.sfpMat}>
                  <boxGeometry args={[0.024, 0.018, 0.012]} />
                </mesh>
              )}
            </group>
          ))}
          <mesh position={[-0.36, 0.048, faceZ + 0.021]} material={data.badgeMat}>
            <boxGeometry args={[0.09, 0.014, 0.006]} />
          </mesh>
          <mesh position={[0.20, 0.048, faceZ + 0.021]}>
            <boxGeometry args={[0.05, 0.012, 0.006]} />
            <meshStandardMaterial color={idx === 0 ? "#4a84c9" : "#44a088"} roughness={0.4} metalness={0.3} />
          </mesh>
        </group>
      ))}

      {/* 2x 1U Keystone Patch Panels */}
      {[1.00, 0.70].map((ppY) => (
        <group key={ppY} position={[0, ppY, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={data.frameMat}>
            <boxGeometry args={[0.88, 0.10, rackD - 0.08]} />
          </mesh>
          <mesh position={[-0.01, 0, faceZ + 0.018]} material={data.badgeMat}>
            <boxGeometry args={[0.78, 0.052, 0.01]} />
          </mesh>
        </group>
      ))}

      {/* InstancedMesh RJ45 Port Cavities */}
      <instancedMesh ref={jacksRef} args={[undefined, undefined, data.jackPositions.length]} material={data.jackMat}>
        <boxGeometry args={[0.032, 0.026, 0.012]} />
      </instancedMesh>

      {/* 1U Perforated Ventilation Panel */}
      <mesh position={[0, 0.56, faceZ - 0.01]} material={data.perfMat}>
        <boxGeometry args={[0.88, 0.10, 0.055]} />
      </mesh>

      {/* 4x 2U Enterprise Rack Servers (8 SFF HDD/SSD bays each) */}
      {[0.36, 0.10, -0.16, -0.42].map((ry) => (
        <group key={ry} position={[0, ry, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={data.bezelMat}>
            <boxGeometry args={[0.88, 0.22, rackD - 0.07]} />
          </mesh>
          {(compact ? [-0.33, -0.225, -0.12, -0.015, 0.09, 0.195] : [-0.35, -0.272, -0.194, -0.116, -0.038, 0.04, 0.118, 0.196]).map((bx) => (
            <group key={bx} position={[bx, -0.008, faceZ + 0.018]}>
              <mesh material={data.caddyMat}>
                <boxGeometry args={[compact ? 0.09 : 0.068, 0.155, 0.018]} />
              </mesh>
              <mesh position={[0, -0.048, 0.012]} material={data.latchMat}>
                <boxGeometry args={[compact ? 0.066 : 0.05, 0.022, 0.012]} />
              </mesh>
              <mesh position={[0.018, 0.048, 0.012]} material={data.badgeMat}>
                <boxGeometry args={[0.014, 0.016, 0.008]} />
              </mesh>
            </group>
          ))}
          {/* Power button & brushed rack handles */}
          <mesh position={[0.34, 0.014, faceZ + 0.022]} rotation={[Math.PI / 2, 0, 0]} material={data.pwrBtnMat}>
            <cylinderGeometry args={[0.014, 0.014, 0.014, 10]} />
          </mesh>
          {[-0.432, 0.432].map((hx) => (
            <mesh key={hx} position={[hx, 0, faceZ + 0.028]} material={data.latchMat}>
              <boxGeometry args={[0.028, 0.175, 0.034]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 3U RAID NAS Storage Array (10 vertical LFF drive bays) */}
      <group position={[0, -0.72, 0]}>
        <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={data.bezelMat}>
          <boxGeometry args={[0.88, 0.30, rackD - 0.07]} />
        </mesh>
        {(compact ? [-0.33, -0.22, -0.11, 0, 0.11, 0.22] : [-0.36, -0.298, -0.236, -0.174, -0.112, -0.05, 0.012, 0.074, 0.136, 0.198]).map((cx) => (
          <group key={cx} position={[cx, -0.012, faceZ + 0.02]}>
            <mesh material={data.caddyMat}>
              <boxGeometry args={[compact ? 0.088 : 0.052, 0.225, 0.018]} />
            </mesh>
            <mesh position={[0, -0.075, 0.012]} material={data.latchMat}>
              <boxGeometry args={[compact ? 0.068 : 0.038, 0.026, 0.012]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0.34, 0.04, faceZ + 0.022]} material={data.badgeMat}>
          <boxGeometry args={[0.095, 0.045, 0.01]} />
        </mesh>
      </group>

      {/* 2x 2U Enterprise UPS Modules */}
      {[-0.97, -1.14].map((uy) => (
        <group key={uy} position={[0, uy, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={data.frameMat}>
            <boxGeometry args={[0.88, 0.14, rackD - 0.08]} />
          </mesh>
          <mesh position={[-0.14, 0, faceZ + 0.02]} material={data.perfMat}>
            <boxGeometry args={[0.52, 0.092, 0.014]} />
          </mesh>
          <mesh position={[0.29, 0, faceZ + 0.022]} material={data.badgeMat}>
            <boxGeometry args={[0.20, 0.066, 0.012]} />
          </mesh>
        </group>
      ))}

      {/* Curved Cat6 / Fiber Patch Cables + Molded RJ45/SFP Connector Plugs */}
      {data.cableEntries.map((c, idx) => (
        <group key={idx}>
          <mesh geometry={c.geo} material={c.mat} castShadow={!compact} />
          <mesh position={c.start} material={plugMat}>
            <boxGeometry args={[0.02, 0.02, 0.024]} />
          </mesh>
          <mesh position={c.end} material={plugMat}>
            <boxGeometry args={[0.02, 0.02, 0.024]} />
          </mesh>
        </group>
      ))}

      {/* All Rack LEDs in ONE GPU Shader InstancedMesh Draw Call! */}
      <LedBank3D specs={data.ledSpecs} sceneStateRef={sceneStateRef} />

      {/* Subtle local front reflection light (switches OFF during power_off; room stays lit!) */}
      <pointLight
        ref={faultLightRef}
        position={[0.02, 0.08, faceZ + 0.42]}
        color="#ff2d2d"
        intensity={1.15}
        distance={3.1}
        decay={2}
      />
    </group>
  );
}
