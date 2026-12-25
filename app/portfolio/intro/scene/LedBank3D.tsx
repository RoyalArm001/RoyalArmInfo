"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RESTART_TIMELINE, type IntroPhase } from "../controller";
import type { LiveSceneState } from "./ServerRack3D";

export interface LedInstanceSpec {
  position: [number, number, number];
  scale: [number, number, number];
  /** Random phase offset (0..2π) */
  phase: number;
  /** Blink frequency in Hz (0.83–3.33 Hz => 300–1200ms intervals!) */
  freq: number;
  /** Burst modulation seed */
  burst: number;
  /** 0 = first to turn off (top), 1 = last (bottom) */
  shutdownOrder: number;
  /** 0 = first to illuminate (PSU/bottom), 1 = last (top switch) */
  bootOrder: number;
  /** 1 = background aisle rack subtle standby LED */
  isBg?: number;
  /** 1 = PSU/power indicator activates first during boot */
  isPsu?: number;
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aPhase;
  attribute float aFreq;
  attribute float aBurst;
  attribute float aShutdownOrder;
  attribute float aBootOrder;
  attribute float aIsBg;
  attribute float aIsPsu;

  uniform float uTime;
  uniform float uPhaseIdx;
  uniform float uRestartMs;

  varying vec3 vColor;
  varying float vBrightness;

  float hash1(float n) {
    return fract(sin(n) * 43758.5453123);
  }

  void main() {
    vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * worldPos;

    // Independent blinking interval (300–1200ms) + realistic network burst modulation
    float cyc = sin(uTime * aFreq * 6.2831853 + aPhase);
    float fastPulse = sin(uTime * (aFreq * 3.1 + 1.4) + aPhase * 1.9);
    float burstWindow = step(0.15, sin(uTime * (0.45 + aBurst * 0.65) + aBurst * 6.28));
    float activity = step(-0.08, cyc) * (0.7 + 0.3 * step(-0.15, fastPulse));
    float blink = mix(0.14, 1.0, max(activity, burstWindow * step(0.35, fastPulse)));

    // Subtle background aisle rack LEDs (stay cool cyan-blue / dim emerald)
    if (aIsBg > 0.5) {
      float bgBlink = mix(0.28, 0.95, step(0.0, sin(uTime * aFreq * 3.6 + aPhase)));
      vColor = vec3(0.22, 0.72, 0.95);
      vBrightness = bgBlink * 0.85;
      return;
    }

    vec3 red = vec3(1.0, 0.14, 0.14);
    vec3 amber = vec3(1.0, 0.66, 0.1);
    vec3 green = vec3(0.13, 0.92, 0.46);
    vec3 offCol = vec3(0.08, 0.11, 0.15);

    // Phase 0: error_404 / server_scene (RED independent continuous blinking)
    if (uPhaseIdx < 0.5) {
      vColor = red;
      vBrightness = 0.25 + blink * 2.15;
      return;
    }

    // Phase 1: shutdown (sequential top -> bottom power off within 0..1.5s)
    if (uPhaseIdx < 1.5) {
      float offAt = 120.0 + aShutdownOrder * 1160.0;
      if (uRestartMs >= offAt) {
        vColor = offCol;
        vBrightness = 0.22;
      } else {
        float k = clamp((offAt - uRestartMs) / 140.0, 0.0, 1.0);
        vColor = red;
        vBrightness = 0.25 + k * 2.1;
      }
      return;
    }

    // Phase 2: power_off (all main indicators completely OFF; room stays lit!)
    if (uPhaseIdx < 2.5) {
      vColor = offCol;
      vBrightness = 0.18;
      return;
    }

    // Phase 3: booting (PSU first, then amber sequentially -> green, over 2.5s..6.5s)
    if (uPhaseIdx < 3.5) {
      float bootStart = ${RESTART_TIMELINE.POWER_OFF_END_MS.toFixed(1)} + (aIsPsu > 0.5 ? aBootOrder * 320.0 : 380.0 + aBootOrder * 2200.0);
      if (uRestartMs < bootStart) {
        vColor = offCol;
        vBrightness = 0.18;
      } else {
        float age = uRestartMs - bootStart;
        float toGreen = clamp((age - 420.0) / 680.0, 0.0, 1.0);
        vColor = mix(amber, green, toGreen);
        vBrightness = toGreen < 1.0 ? 1.55 : (0.32 + blink * 1.9);
      }
      return;
    }

    // Phase 4: online / scene_fade (all green LEDs blinking independently!)
    vColor = green;
    vBrightness = 0.28 + blink * 2.05;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vBrightness;

  void main() {
    gl_FragColor = vec4(vColor * vBrightness, 1.0);
  }
`;

function phaseToIndex(phase: IntroPhase): number {
  if (phase === "error_404" || phase === "server_scene") return 0;
  if (phase === "shutdown") return 1;
  if (phase === "power_off") return 2;
  if (phase === "booting") return 3;
  return 4;
}

export default function LedBank3D({
  specs,
  sceneStateRef,
}: {
  specs: LedInstanceSpec[];
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const n = specs.length;
    const phases = new Float32Array(n);
    const freqs = new Float32Array(n);
    const bursts = new Float32Array(n);
    const shutdowns = new Float32Array(n);
    const boots = new Float32Array(n);
    const isBgs = new Float32Array(n);
    const isPsus = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const s = specs[i];
      phases[i] = s.phase;
      freqs[i] = s.freq;
      bursts[i] = s.burst;
      shutdowns[i] = s.shutdownOrder;
      boots[i] = s.bootOrder;
      isBgs[i] = s.isBg ?? 0;
      isPsus[i] = s.isPsu ?? 0;
    }

    geo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute("aFreq", new THREE.InstancedBufferAttribute(freqs, 1));
    geo.setAttribute("aBurst", new THREE.InstancedBufferAttribute(bursts, 1));
    geo.setAttribute("aShutdownOrder", new THREE.InstancedBufferAttribute(shutdowns, 1));
    geo.setAttribute("aBootOrder", new THREE.InstancedBufferAttribute(boots, 1));
    geo.setAttribute("aIsBg", new THREE.InstancedBufferAttribute(isBgs, 1));
    geo.setAttribute("aIsPsu", new THREE.InstancedBufferAttribute(isPsus, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uPhaseIdx: { value: 0 },
        uRestartMs: { value: 0 },
      },
    });

    return { geometry: geo, material: mat };
  }, [specs]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      dummy.position.set(s.position[0], s.position[1], s.position[2]);
      dummy.scale.set(s.scale[0], s.scale[1], s.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [specs]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
    material.uniforms.uPhaseIdx.value = phaseToIndex(sceneStateRef.current.phase);
    material.uniforms.uRestartMs.value = sceneStateRef.current.restartElapsedMs;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, specs.length]}
      frustumCulled={false}
      name="gpu-led-bank"
    />
  );
}
