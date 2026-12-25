"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RESTART_TIMELINE, type IntroPhase } from "../controller";

interface LedSpec {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  phase: number;
  speed: number;
  mode: "blink" | "flicker" | "steady";
  /** 0 = first to turn off (top), 1 = last to turn off (bottom). */
  shutdownOrder: number;
  /** 0 = first to boot (UPS/bottom), 1 = last to boot (top switch). */
  bootOrder: number;
}

const COLOR_RED = new THREE.Color("#ff3030");
const COLOR_EMISSIVE_RED = new THREE.Color("#ff1e1e");
const COLOR_AMBER = new THREE.Color("#ffb020");
const COLOR_EMISSIVE_AMBER = new THREE.Color("#ff9500");
const COLOR_GREEN = new THREE.Color("#22e578");
const COLOR_EMISSIVE_GREEN = new THREE.Color("#10c965");
const COLOR_OFF = new THREE.Color("#11151b");
const TMP_COLOR = new THREE.Color();
const TMP_EMISSIVE = new THREE.Color();

function makeCableGeometry(
  start: [number, number, number],
  mid1: [number, number, number],
  mid2: [number, number, number],
  end: [number, number, number],
  radius = 0.009,
) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...start),
    new THREE.Vector3(...mid1),
    new THREE.Vector3(...mid2),
    new THREE.Vector3(...end),
  ]);
  return new THREE.TubeGeometry(curve, 18, radius, 6, false);
}

function hashUnit(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export interface LiveSceneState {
  phase: IntroPhase;
  restartElapsedMs: number;
}

export default function ServerRack3D({
  position = [-0.74, 0, -0.18],
  rotation = [0, 0.30, 0],
  compact = false,
  sceneStateRef,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  compact?: boolean;
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
}) {
  const ledRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const faultLightRef = useRef<THREE.PointLight>(null);

  const rackW = 1.08;
  const rackH = 2.74;
  const rackD = 0.88;
  const faceZ = rackD / 2 - 0.04;

  const leds = useMemo<LedSpec[]>(() => {
    const raw: Omit<LedSpec, "shutdownOrder" | "bootOrder">[] = [];
    let seed = 1;

    // 2x Managed network switches
    for (const sy of [1.08, 0.90]) {
      const portCount = compact ? 10 : 16;
      for (let i = 0; i < portCount; i++) {
        const px = -0.34 + (i / (portCount - 1)) * 0.56;
        raw.push({
          id: `sw-${sy}-${i}`,
          position: [px, sy + 0.025, faceZ + 0.022],
          size: [0.015, 0.01, 0.008],
          phase: hashUnit(seed++) * Math.PI * 2,
          speed: 1.8 + hashUnit(seed++) * 4.5,
          mode: i % 5 === 0 ? "steady" : i % 2 === 0 ? "flicker" : "blink",
        });
      }
      raw.push({
        id: `sw-fault-${sy}`,
        position: [0.36, sy + 0.012, faceZ + 0.024],
        size: [0.036, 0.012, 0.01],
        phase: hashUnit(seed++) * 6.28,
        speed: 2.2,
        mode: "blink",
      });
    }

    // 4x 2U enterprise rack servers
    for (const ry of [0.36, 0.04, -0.28, -0.60]) {
      const bays = compact ? 4 : 6;
      for (let b = 0; b < bays; b++) {
        const bx = -0.36 + b * (compact ? 0.145 : 0.098);
        raw.push({
          id: `srv-${ry}-bay-${b}`,
          position: [bx, ry + 0.032, faceZ + 0.028],
          size: [0.014, 0.014, 0.01],
          phase: hashUnit(seed++) * Math.PI * 2,
          speed: 1.4 + hashUnit(seed++) * 5.2,
          mode: b === 0 ? "steady" : b % 3 === 0 ? "flicker" : "blink",
        });
      }
      raw.push({
        id: `srv-${ry}-pwr`,
        position: [0.35, ry + 0.04, faceZ + 0.028],
        size: [0.024, 0.014, 0.01],
        phase: hashUnit(seed++) * 6.28,
        speed: 0.9,
        mode: "steady",
      });
      raw.push({
        id: `srv-${ry}-err`,
        position: [0.35, ry - 0.015, faceZ + 0.028],
        size: [0.042, 0.012, 0.01],
        phase: hashUnit(seed++) * 6.28,
        speed: 3.1 + hashUnit(seed++) * 1.4,
        mode: "blink",
      });
    }

    // 3U RAID NAS array
    for (let c = 0; c < (compact ? 4 : 8); c++) {
      const cx = -0.36 + c * (compact ? 0.145 : 0.075);
      raw.push({
        id: `nas-${c}`,
        position: [cx, -0.88, faceZ + 0.028],
        size: [0.014, 0.022, 0.01],
        phase: hashUnit(seed++) * 6.28,
        speed: 2.0 + hashUnit(seed++) * 3.8,
        mode: c % 2 === 0 ? "blink" : "flicker",
      });
    }
    raw.push({
      id: "nas-status",
      position: [0.36, -0.94, faceZ + 0.028],
      size: [0.056, 0.018, 0.012],
      phase: 0.4,
      speed: 2.4,
      mode: "blink",
    });

    // 2U UPS fault/status bar
    raw.push({
      id: "ups-bar",
      position: [0.32, -1.21, faceZ + 0.026],
      size: [0.14, 0.022, 0.012],
      phase: 1.7,
      speed: 1.5,
      mode: "blink",
    });

    // Compute strict top-to-bottom shutdown order and bottom-to-top boot order.
    const yMin = -1.25;
    const yMax = 1.15;
    return raw.map((spec, idx) => {
      const yNorm = THREE.MathUtils.clamp((spec.position[1] - yMin) / (yMax - yMin), 0, 1);
      const jitter = (idx % 7) * 0.02;
      return {
        ...spec,
        shutdownOrder: THREE.MathUtils.clamp(1 - yNorm + jitter * 0.6, 0, 1),
        bootOrder: THREE.MathUtils.clamp(yNorm * 0.88 + jitter, 0, 1),
      };
    });
  }, [compact, faceZ]);

  const cables = useMemo(() => {
    const specs: { geo: THREE.TubeGeometry; color: string }[] = [];
    const cableDefs: {
      start: [number, number, number];
      end: [number, number, number];
      out: number;
      color: string;
    }[] = [
      { start: [-0.30, 1.06, faceZ + 0.025], end: [-0.30, 0.72, faceZ + 0.025], out: 0.11, color: "#1d2633" },
      { start: [-0.22, 1.06, faceZ + 0.025], end: [-0.22, 0.72, faceZ + 0.025], out: 0.13, color: "#28384a" },
      { start: [-0.14, 1.06, faceZ + 0.025], end: [-0.10, 0.72, faceZ + 0.025], out: 0.10, color: "#4c2830" },
      { start: [0.04, 0.88, faceZ + 0.025], end: [0.14, 0.72, faceZ + 0.025], out: 0.12, color: "#1f2a38" },
      { start: [0.16, 0.88, faceZ + 0.025], end: [0.46, 0.36, faceZ - 0.02], out: 0.14, color: "#2a394b" },
      { start: [0.22, 1.06, faceZ + 0.025], end: [0.46, 0.04, faceZ - 0.02], out: 0.15, color: "#5e2830" },
      { start: [0.10, 0.72, faceZ + 0.025], end: [0.46, -0.28, faceZ - 0.02], out: 0.13, color: "#1d2633" },
      { start: [-0.02, 0.72, faceZ + 0.025], end: [0.46, -0.94, faceZ - 0.02], out: 0.14, color: "#243447" },
    ];
    for (const def of cableDefs) {
      const midX = def.start[0] + (def.end[0] - def.start[0]) * 0.48;
      specs.push({
        color: def.color,
        geo: makeCableGeometry(
          def.start,
          [def.start[0], def.start[1] - 0.03, faceZ + def.out],
          [Math.min(0.49, midX + 0.08), (def.start[1] + def.end[1]) * 0.5, faceZ + def.out],
          def.end,
          0.0085,
        ),
      });
    }
    return specs;
  }, [faceZ]);

  const materials = useMemo(
    () => ({
      frame: new THREE.MeshStandardMaterial({ color: "#0e1217", metalness: 0.78, roughness: 0.42 }),
      side: new THREE.MeshStandardMaterial({ color: "#11161d", metalness: 0.65, roughness: 0.5 }),
      bezel: new THREE.MeshStandardMaterial({ color: "#181d25", metalness: 0.62, roughness: 0.36 }),
      latch: new THREE.MeshStandardMaterial({ color: "#2b323d", metalness: 0.75, roughness: 0.32 }),
      vent: new THREE.MeshStandardMaterial({ color: "#080b0f", metalness: 0.4, roughness: 0.7 }),
      rail: new THREE.MeshStandardMaterial({ color: "#242c36", metalness: 0.85, roughness: 0.28 }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      for (const cable of cables) cable.geo.dispose();
    };
  }, [cables]);

  useEffect(() => {
    return () => {
      for (const mat of Object.values(materials)) mat.dispose();
    };
  }, [materials]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const { phase, restartElapsedMs } = sceneStateRef.current;

    for (let i = 0; i < leds.length; i++) {
      const mat = ledRefs.current[i];
      if (!mat) continue;
      const spec = leds[i];

      let wave = 1;
      if (spec.mode === "blink") {
        wave = Math.sin(t * spec.speed + spec.phase) > 0.05 ? 1 : 0.14;
      } else if (spec.mode === "flicker") {
        const w = Math.sin(t * spec.speed + spec.phase) * Math.sin(t * spec.speed * 2.3 + spec.phase * 1.7);
        wave = w > 0.18 ? 1 : 0.22;
      } else {
        wave = 0.82 + Math.sin(t * 1.6 + spec.phase) * 0.18;
      }

      if (phase === "error_404" || phase === "server_scene") {
        mat.color.copy(COLOR_RED);
        mat.emissive.copy(COLOR_EMISSIVE_RED);
        mat.emissiveIntensity = 0.55 + wave * 2.55;
      } else if (phase === "shutdown") {
        // Sequential top-to-bottom red LED power-down between 120ms and 1280ms
        const offAtMs = 120 + spec.shutdownOrder * 1_160;
        if (restartElapsedMs >= offAtMs) {
          mat.color.copy(COLOR_OFF);
          mat.emissive.copy(COLOR_OFF);
          mat.emissiveIntensity = 0;
        } else {
          const fade = THREE.MathUtils.clamp((offAtMs - restartElapsedMs) / 140, 0, 1);
          mat.color.copy(COLOR_RED);
          mat.emissive.copy(COLOR_EMISSIVE_RED);
          mat.emissiveIntensity = fade * 2.6;
        }
      } else if (phase === "power_off") {
        mat.color.copy(COLOR_OFF);
        mat.emissive.copy(COLOR_OFF);
        mat.emissiveIntensity = 0;
      } else if (phase === "booting") {
        // One-by-one illumination starting AMBER then settling smoothly to GREEN
        const bootStartMs = RESTART_TIMELINE.POWER_OFF_END_MS + spec.bootOrder * 2_250;
        if (restartElapsedMs < bootStartMs) {
          mat.color.copy(COLOR_OFF);
          mat.emissive.copy(COLOR_OFF);
          mat.emissiveIntensity = 0;
        } else {
          const ageMs = restartElapsedMs - bootStartMs;
          const greenMix = THREE.MathUtils.clamp((ageMs - 320) / 560, 0, 1);
          TMP_COLOR.copy(COLOR_AMBER).lerp(COLOR_GREEN, greenMix);
          TMP_EMISSIVE.copy(COLOR_EMISSIVE_AMBER).lerp(COLOR_EMISSIVE_GREEN, greenMix);
          mat.color.copy(TMP_COLOR);
          mat.emissive.copy(TMP_EMISSIVE);
          const activity = spec.mode === "steady" ? 1 : Math.sin(t * (spec.speed * 1.6) + spec.phase) > -0.25 ? 1 : 0.35;
          mat.emissiveIntensity = (greenMix < 1 ? 1.8 : 0.9 + activity * 1.7);
        }
      } else {
        // ONLINE: healthy green indicators with subtle realistic activity
        const healthyWave =
          spec.mode === "steady"
            ? 0.92 + Math.sin(t * 1.4 + spec.phase) * 0.08
            : Math.sin(t * spec.speed * 1.15 + spec.phase) > -0.15
              ? 1
              : 0.34;
        mat.color.copy(COLOR_GREEN);
        mat.emissive.copy(COLOR_EMISSIVE_GREEN);
        mat.emissiveIntensity = 0.55 + healthyWave * 1.95;
      }
    }

    if (faultLightRef.current) {
      if (phase === "error_404" || phase === "server_scene") {
        faultLightRef.current.color.copy(COLOR_RED);
        faultLightRef.current.intensity = 1.65 + Math.sin(t * 2.8) * 0.35;
      } else if (phase === "shutdown") {
        const k = THREE.MathUtils.clamp(1 - restartElapsedMs / 1_250, 0, 1);
        faultLightRef.current.color.copy(COLOR_RED);
        faultLightRef.current.intensity = k * 1.6;
      } else if (phase === "power_off") {
        faultLightRef.current.intensity = 0;
      } else if (phase === "booting") {
        const p = THREE.MathUtils.clamp(
          (restartElapsedMs - RESTART_TIMELINE.POWER_OFF_END_MS) /
            (RESTART_TIMELINE.BOOT_END_MS - RESTART_TIMELINE.POWER_OFF_END_MS),
          0,
          1,
        );
        TMP_COLOR.copy(COLOR_AMBER).lerp(COLOR_GREEN, Math.max(0, (p - 0.35) / 0.65));
        faultLightRef.current.color.copy(TMP_COLOR);
        faultLightRef.current.intensity = 0.4 + p * 1.4;
      } else {
        faultLightRef.current.color.copy(COLOR_GREEN);
        faultLightRef.current.intensity = 1.7 + Math.sin(t * 1.8) * 0.18;
      }
    }
  });

  return (
    <group position={position} rotation={rotation} name="enterprise-server-rack">
      {/* Leveling feet grounded at y = -1.35 */}
      {[
        [-0.46, -1.32, -0.36],
        [0.46, -1.32, -0.36],
        [-0.46, -1.32, 0.36],
        [0.46, -1.32, 0.36],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow material={materials.rail}>
          <cylinderGeometry args={[0.045, 0.055, 0.06, 12]} />
        </mesh>
      ))}

      {/* Steel frame & enclosure */}
      <mesh position={[0, rackH / 2 + 0.02, 0]} castShadow receiveShadow material={materials.frame}>
        <boxGeometry args={[rackW + 0.04, 0.08, rackD + 0.04]} />
      </mesh>
      <mesh position={[0, rackH / 2 + 0.062, -0.05]} material={materials.vent}>
        <boxGeometry args={[0.72, 0.01, 0.42]} />
      </mesh>
      <mesh position={[0, -rackH / 2 + 0.08, 0]} castShadow receiveShadow material={materials.frame}>
        <boxGeometry args={[rackW + 0.04, 0.08, rackD + 0.04]} />
      </mesh>
      <mesh position={[0, 0.04, -rackD / 2 + 0.02]} castShadow receiveShadow material={materials.side}>
        <boxGeometry args={[rackW, rackH, 0.04]} />
      </mesh>
      <mesh position={[-rackW / 2 + 0.02, 0.04, 0]} castShadow receiveShadow material={materials.side}>
        <boxGeometry args={[0.04, rackH, rackD]} />
      </mesh>
      <mesh position={[rackW / 2 - 0.02, 0.04, 0]} castShadow receiveShadow material={materials.side}>
        <boxGeometry args={[0.04, rackH, rackD]} />
      </mesh>

      {[-0.45, 0.45].map((rx) => (
        <mesh key={rx} position={[rx, 0.04, faceZ]} castShadow material={materials.rail}>
          <boxGeometry args={[0.045, rackH - 0.14, 0.04]} />
        </mesh>
      ))}

      {/* 1U PDU */}
      <mesh position={[0, 1.24, 0.02]} castShadow receiveShadow material={materials.frame}>
        <boxGeometry args={[0.92, 0.10, rackD - 0.08]} />
      </mesh>
      <mesh position={[-0.2, 1.24, faceZ + 0.02]} material={materials.vent}>
        <boxGeometry args={[0.42, 0.036, 0.01]} />
      </mesh>

      {/* 2x Managed Network Switches */}
      {[1.08, 0.90].map((sy, si) => (
        <group key={sy} position={[0, sy, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={materials.bezel}>
            <boxGeometry args={[0.92, 0.135, rackD - 0.08]} />
          </mesh>
          <mesh position={[-0.08, -0.01, faceZ + 0.018]} material={materials.vent}>
            <boxGeometry args={[0.62, 0.068, 0.016]} />
          </mesh>
          {[-0.445, 0.445].map((ex) => (
            <mesh key={ex} position={[ex, 0, faceZ + 0.014]} material={materials.latch}>
              <boxGeometry args={[0.04, 0.125, 0.018]} />
            </mesh>
          ))}
          <mesh position={[0.29, -0.01, faceZ + 0.019]} material={materials.rail}>
            <boxGeometry args={[0.08, 0.06, 0.018]} />
          </mesh>
          <mesh position={[-0.32, 0.048, faceZ + 0.02]}>
            <boxGeometry args={[0.14, 0.012, 0.008]} />
            <meshStandardMaterial color={si === 0 ? "#4c5664" : "#3b4452"} metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* 1U Patch Panel */}
      <group position={[0, 0.72, 0]}>
        <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={materials.frame}>
          <boxGeometry args={[0.92, 0.12, rackD - 0.08]} />
        </mesh>
        <mesh position={[-0.05, 0, faceZ + 0.02]} material={materials.vent}>
          <boxGeometry args={[0.72, 0.048, 0.014]} />
        </mesh>
      </group>

      {/* Ventilation Panel */}
      <group position={[0, 0.56, 0]}>
        <mesh position={[0, 0, faceZ - 0.01]} material={materials.frame}>
          <boxGeometry args={[0.92, 0.11, 0.06]} />
        </mesh>
        {[-0.03, 0, 0.03].map((ly) => (
          <mesh key={ly} position={[0, ly, faceZ + 0.022]} material={materials.vent}>
            <boxGeometry args={[0.78, 0.014, 0.008]} />
          </mesh>
        ))}
      </group>

      {/* 4x 2U Rack Servers */}
      {[0.36, 0.04, -0.28, -0.60].map((ry) => (
        <group key={ry} position={[0, ry, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={materials.bezel}>
            <boxGeometry args={[0.92, 0.255, rackD - 0.07]} />
          </mesh>
          {(compact ? [-0.30, -0.15, 0, 0.15] : [-0.33, -0.21, -0.09, 0.03, 0.15, 0.27]).map((bx) => (
            <group key={bx} position={[bx, -0.01, faceZ + 0.018]}>
              <mesh material={materials.vent}>
                <boxGeometry args={[compact ? 0.125 : 0.10, 0.175, 0.018]} />
              </mesh>
              <mesh position={[0, -0.045, 0.012]} material={materials.latch}>
                <boxGeometry args={[compact ? 0.095 : 0.072, 0.022, 0.014]} />
              </mesh>
            </group>
          ))}
          {[-0.45, 0.45].map((ex) => (
            <mesh key={ex} position={[ex, 0, faceZ + 0.028]} material={materials.latch}>
              <boxGeometry args={[0.034, 0.20, 0.034]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 3U RAID NAS */}
      <group position={[0, -0.94, 0]}>
        <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={materials.bezel}>
          <boxGeometry args={[0.92, 0.34, rackD - 0.07]} />
        </mesh>
        {(compact ? [-0.28, -0.12, 0.04, 0.20] : [-0.34, -0.24, -0.14, -0.04, 0.06, 0.16, 0.26]).map((cx) => (
          <mesh key={cx} position={[cx, -0.02, faceZ + 0.02]} material={materials.vent}>
            <boxGeometry args={[compact ? 0.12 : 0.078, 0.22, 0.018]} />
          </mesh>
        ))}
      </group>

      {/* 2U UPS */}
      <group position={[0, -1.21, 0]}>
        <mesh position={[0, 0, 0.02]} castShadow receiveShadow material={materials.frame}>
          <boxGeometry args={[0.92, 0.18, rackD - 0.08]} />
        </mesh>
        {[-0.04, 0, 0.04].map((vy) => (
          <mesh key={vy} position={[-0.14, vy, faceZ + 0.02]} material={materials.vent}>
            <boxGeometry args={[0.52, 0.018, 0.01]} />
          </mesh>
        ))}
      </group>

      {/* Curved Ethernet patch cables */}
      {cables.map((c, idx) => (
        <mesh key={idx} geometry={c.geo} castShadow>
          <meshStandardMaterial color={c.color} roughness={0.58} metalness={0.18} />
        </mesh>
      ))}

      {/* Status LEDs (Red -> Off -> Amber -> Green) */}
      {leds.map((led, idx) => (
        <mesh key={led.id} position={led.position}>
          <boxGeometry args={led.size} />
          <meshStandardMaterial
            ref={(el) => {
              ledRefs.current[idx] = el;
            }}
            color="#ff3030"
            emissive="#ff1e1e"
            emissiveIntensity={2.4}
            roughness={0.25}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Dynamic spill light matching rack state */}
      <pointLight
        ref={faultLightRef}
        position={[0.05, 0.12, faceZ + 0.45]}
        color="#ff2e2e"
        intensity={1.65}
        distance={3.8}
        decay={2}
      />
    </group>
  );
}
