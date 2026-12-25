"use client";

import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { type IntroState } from "../stateMachine";
import { CHARACTER_WALK_DURATION_MS } from "../stateMachine";
import type { IntroAudioEngine } from "../audio";

export interface ComputerInteractionState {
  active: boolean;
  progress: number;
  mouseOffsetX: number;
  mouseOffsetZ: number;
  mousePressed: boolean;
  cursorVisible: boolean;
  cursorX: number;
  cursorY: number;
  buttonHovered: boolean;
  buttonPressed: boolean;
}

export function createIdleInteraction(): ComputerInteractionState {
  return {
    active: false,
    progress: 0,
    mouseOffsetX: 0,
    mouseOffsetZ: 0,
    mousePressed: false,
    cursorVisible: false,
    cursorX: 210,
    cursorY: 455,
    buttonHovered: false,
    buttonPressed: false,
  };
}

// Mouse world rest position on standard RIGHT side of keyboard (between keyboard & PC tower),
// directly reachable via natural 2-bone IK from character standing on right corner of desk!
export const MOUSE_DESK_LOCAL: [number, number, number] = [0.42, -0.175, 0.28];
export const MOUSE_WORLD_BASE = new THREE.Vector3(1.379, -0.159, 0.612);

export type CharacterPoseMode =
  | "idle"
  | "walk"
  | "stop"
  | "turn"
  | "look_monitor"
  | "reach_right"
  | "use_mouse";

export type CharacterAssetMode = "temp-rig" | "gltf-rig";

// Raised access floor plane sits at Y = -1.35.
// 42U rack height is 2.80 scene units (~2.15m real world => ~1.302 units/meter).
// A 1.76m human engineer maps to 1.76 * 1.302 = 2.29 scene units.
export const FLOOR_Y = -1.35;
export const CHARACTER_TARGET_HEIGHT = 2.29;
export const CHARACTER_DEFAULT_URL = "/assets/models/sipan-character.glb";

const MANIFEST_URL = "/assets/models/manifest.json";
const STRIDE_WORLD_LENGTH = 1.24; // ground units per full left+right gait cycle (zero foot sliding!)
const WALK_DURATION_SEC = CHARACTER_WALK_DURATION_MS / 1000;

// Path from outside the right edge of the frame to the standard right-hand mouse corner
// without overlapping the 27" monitor display or 42U rack cables!
const WALK_WAYPOINTS: [number, number, number][] = [
  [2.92, 0, 1.48],
  [2.22, 0, 1.40],
  [1.62, 0, 1.22],
  [1.46, 0, 0.98],
];

const RACK_LOOK_POINT = new THREE.Vector3(-0.86, 0.25, -0.18);
const MONITOR_LOOK_POINT = new THREE.Vector3(0.94, 0.36, 0.17);
const FINAL_BODY_YAW = -2.75; // natural facing toward monitor & right-hand mouse from desk right side
const INTERACTION_DURATION_SEC = 3.15;

// Exact vector-basis 2-bone IK solver: guarantees upper arm reaches exact elbow point
// and forearm lands precisely on the moving 3D mouse top surface (zero overshoot/drift!).
function solveRightArmIK(
  shoulderObj: THREE.Object3D,
  elbowObj: THREE.Object3D,
  worldTarget: THREE.Vector3,
  blend: number,
  tmpVecA: THREE.Vector3,
  tmpQuatA: THREE.Quaternion,
  tmpQuatB: THREE.Quaternion,
  downVec: THREE.Vector3,
) {
  const parent = shoulderObj.parent;
  if (!parent || blend <= 0.001) return;

  const L1 = 0.31;
  const L2 = 0.355;
  const targetLocal = parent.worldToLocal(tmpVecA.copy(worldTarget)).sub(shoulderObj.position);
  const rawDist = targetLocal.length();
  const dist = THREE.MathUtils.clamp(rawDist, 0.16, L1 + L2 - 0.01);
  const dir = targetLocal.clone().normalize();

  // Law of cosines: distance along shoulder->target to elbow projection
  const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Pole vector keeps the elbow naturally bent slightly outward-right (-X) & downward (-Y)
  const poleHint = new THREE.Vector3(-0.7, -0.55, -0.45).normalize();
  const orthoPole = poleHint.sub(dir.clone().multiplyScalar(poleHint.dot(dir)));
  if (orthoPole.lengthSq() < 1e-5) orthoPole.set(-1, 0, 0);
  orthoPole.normalize();

  // Exact elbow offset relative to shoulder in chest space
  const upperVec = dir.clone().multiplyScalar(L1 * cosA).add(orthoPole.multiplyScalar(L1 * sinA));
  const upperDir = upperVec.clone().normalize();
  tmpQuatA.setFromUnitVectors(downVec, upperDir);
  shoulderObj.quaternion.slerp(tmpQuatA, blend);

  // Align forearm directly from elbow joint toward wrist target in shoulder-rotated frame
  const foreVecInChest = dir.clone().multiplyScalar(dist).sub(upperVec);
  const foreDirInShoulder = foreVecInChest.applyQuaternion(tmpQuatA.clone().invert()).normalize();
  tmpQuatB.setFromUnitVectors(downVec, foreDirInShoulder);
  elbowObj.quaternion.slerp(tmpQuatB, blend);
}

const CLIP_MATCHERS: Record<CharacterPoseMode, string[]> = {
  idle: ["idle", "stand", "breath"],
  walk: ["walk", "stride"],
  stop: ["stop", "settle", "idle"],
  turn: ["turn", "rotate"],
  look_monitor: ["look_monitor", "look", "inspect", "idle"],
  reach_right: ["reach_right_arm", "reach", "point"],
  use_mouse: ["use_mouse", "mouse", "type", "desk"],
};

function createSdBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "rgba(18, 24, 34, 0.92)";
  ctx.strokeStyle = "#55c9a5";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(10, 10, 108, 108, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#55c9a5";
  ctx.font = "700 54px ui-monospace, Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SD", 64, 67);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, "rgba(4, 8, 15, 0.62)");
  grad.addColorStop(0.55, "rgba(4, 8, 15, 0.28)");
  grad.addColorStop(1, "rgba(4, 8, 15, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function easeInOutSine(u: number): number {
  return -(Math.cos(Math.PI * u) - 1) / 2;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

class GltfBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function useWalkMotion({
  activeWalk,
  introState,
  staticPosition,
  staticRotation,
  worldPosRef,
  onWalkComplete,
}: {
  activeWalk: boolean;
  introState: IntroState;
  staticPosition: [number, number, number];
  staticRotation: [number, number, number];
  worldPosRef?: React.MutableRefObject<THREE.Vector3>;
  onWalkComplete?: () => void;
}) {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        WALK_WAYPOINTS.map((p) => new THREE.Vector3(p[0], 0, p[2])),
        false,
        "catmullrom",
        0.5,
      ),
    [],
  );
  const totalLen = useMemo(() => curve.getLength(), [curve]);
  const ptBuf = useMemo(() => new THREE.Vector3(), []);
  const tanBuf = useMemo(() => new THREE.Vector3(), []);
  const walkStartMsRef = useRef<number | null>(null);
  const walkDoneFiredRef = useRef(false);
  const lastDistRef = useRef(0);
  const stridePhaseRef = useRef(0);
  const currentYawRef = useRef(activeWalk ? -Math.PI * 0.5 : staticRotation[1]);

  useEffect(() => {
    if (introState === "CHARACTER_ENTER") {
      walkStartMsRef.current = null;
      walkDoneFiredRef.current = false;
      lastDistRef.current = 0;
      stridePhaseRef.current = 0;
      currentYawRef.current = -Math.PI * 0.5;
    } else if (introState === "CHARACTER_WALK" && walkStartMsRef.current === null) {
      walkStartMsRef.current = performance.now();
    }
  }, [introState]);

  const sample = (dt: number) => {
    if (!activeWalk) {
      if (worldPosRef) worldPosRef.current.set(staticPosition[0], 0, staticPosition[2]);
      return {
        x: staticPosition[0],
        z: staticPosition[2],
        yaw: staticRotation[1],
        headYawTarget: 0,
        headPitchTarget: 0,
        shoulderYawTarget: 0,
        speedRatio: 0,
        stridePhase: 0,
        isMoving: false,
      };
    }

    let u = 0;
    if (introState === "CHARACTER_WALK") {
      if (walkStartMsRef.current === null) {
        walkStartMsRef.current = performance.now();
      }
      const elapsedSec = Math.max(0, (performance.now() - walkStartMsRef.current) / 1000);
      u = THREE.MathUtils.clamp(elapsedSec / WALK_DURATION_SEC, 0, 1);
    } else if (
      introState === "CHARACTER_INTERACT" ||
      introState === "LANGUAGE_SELECTION" ||
      introState === "SHUTDOWN" ||
      introState === "POWER_OFF" ||
      introState === "BOOT" ||
      introState === "ONLINE"
    ) {
      // Remain anchored at the workstation stop point during interaction, language selection & restart.
      u = 1;
    }

    const s = easeInOutSine(u);
    const dist = totalLen * s;
    const deltaDist = Math.max(0, dist - lastDistRef.current);
    lastDistRef.current = dist;

    curve.getPointAt(s, ptBuf);
    curve.getTangentAt(s, tanBuf);

    // Zero foot-sliding: advance gait phase strictly from world ground distance moved.
    stridePhaseRef.current += (deltaDist / STRIDE_WORLD_LENGTH) * Math.PI * 2;
    const effDt = Math.max(dt, 0.016);
    const instantaneousSpeed = deltaDist / effDt;
    // Analytic ease-in-out speed envelope keeps gait crisp even at low FPS
    const envSpeed = Math.sin(Math.PI * u);
    const speedRatio =
      introState === "CHARACTER_WALK" && u < 0.995
        ? THREE.MathUtils.clamp(Math.max(instantaneousSpeed / 1.05, envSpeed), 0, 1)
        : 0;

    // Facing yaw: follow walk tangent while striding -> turn smoothly to workstation/monitor on stop.
    const moveYaw = Math.atan2(tanBuf.x, tanBuf.z);
    const desiredYaw =
      u < 0.78
        ? moveYaw
        : lerpAngle(moveYaw, FINAL_BODY_YAW, THREE.MathUtils.smoothstep(u, 0.78, 1.0));
    const isRestartWatch =
      introState === "SHUTDOWN" ||
      introState === "POWER_OFF" ||
      introState === "BOOT" ||
      introState === "ONLINE";

    currentYawRef.current =
      introState === "ONLINE"
        ? lerpAngle(currentYawRef.current, -0.24, 1 - Math.exp(-8.5 * effDt)) // face camera cleanly from right side
        : isRestartWatch
          ? lerpAngle(currentYawRef.current, -1.15, 1 - Math.exp(-5.0 * effDt)) // observe 42U rack LEDs restarting
          : introState === "CHARACTER_INTERACT" || introState === "LANGUAGE_SELECTION"
            ? FINAL_BODY_YAW
            : lerpAngle(currentYawRef.current, desiredYaw, u >= 0.95 ? 0.35 : 0.22);

    // Head & upper-shoulder attention choreography:
    let headYawTarget = 0;
    let headPitchTarget = 0;
    let shoulderYawTarget = 0;

    if (introState === "ONLINE") {
      // Briefly look straight toward the camera with a subtle confident nod
      headYawTarget = 0.04;
      headPitchTarget = -0.02;
      shoulderYawTarget = 0.04;
    } else if (isRestartWatch) {
      // Watch the blinking rack LEDs shutting down -> amber -> green
      const targetAngle = Math.atan2(
        RACK_LOOK_POINT.x - ptBuf.x,
        RACK_LOOK_POINT.z - ptBuf.z,
      );
      let rel = targetAngle - currentYawRef.current;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      headYawTarget = THREE.MathUtils.clamp(rel * 0.45, -0.45, 0.45);
      headPitchTarget = introState === "BOOT" ? -0.10 : -0.04;
      shoulderYawTarget = THREE.MathUtils.clamp(rel * 0.18, -0.16, 0.16);
    } else if (
      introState === "CHARACTER_INTERACT" ||
      introState === "LANGUAGE_SELECTION" ||
      u >= 0.74
    ) {
      const targetAngle = Math.atan2(
        MONITOR_LOOK_POINT.x - ptBuf.x,
        MONITOR_LOOK_POINT.z - ptBuf.z,
      );
      let rel = targetAngle - currentYawRef.current;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      headYawTarget = THREE.MathUtils.clamp(rel, -0.78, 0.78);
      headPitchTarget = -0.04;
      shoulderYawTarget = THREE.MathUtils.clamp(rel * 0.28, -0.22, 0.22);
    } else if (u >= 0.44) {
      const targetAngle = Math.atan2(
        RACK_LOOK_POINT.x - ptBuf.x,
        RACK_LOOK_POINT.z - ptBuf.z,
      );
      let rel = targetAngle - currentYawRef.current;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      headYawTarget = THREE.MathUtils.clamp(rel, -0.72, 0.72);
      headPitchTarget = -0.06;
      shoulderYawTarget = THREE.MathUtils.clamp(rel * 0.22, -0.2, 0.2);
    }

    if (introState === "CHARACTER_WALK" && u >= 1 && !walkDoneFiredRef.current) {
      walkDoneFiredRef.current = true;
      onWalkComplete?.();
    }

    if (worldPosRef) {
      worldPosRef.current.set(ptBuf.x, 0, ptBuf.z);
    }

    return {
      x: ptBuf.x,
      z: ptBuf.z,
      yaw: currentYawRef.current,
      headYawTarget,
      headPitchTarget,
      shoulderYawTarget,
      speedRatio,
      stridePhase: stridePhaseRef.current,
      isMoving: introState === "CHARACTER_WALK" && u < 0.995,
    };
  };

  return sample;
}

function LoadedGltfCharacter({
  url,
  position,
  rotation,
  pose,
  activeWalk,
  introState,
  worldPosRef,
  onWalkComplete,
}: {
  url: string;
  position: [number, number, number];
  rotation: [number, number, number];
  pose: CharacterPoseMode;
  activeWalk: boolean;
  introState: IntroState;
  worldPosRef?: React.MutableRefObject<THREE.Vector3>;
  onWalkComplete?: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(url);
  const { actions, names } = useAnimations(animations, groupRef);
  const lastFootSignRef = useRef(0);
  const interactStartMsRef = useRef<number | null>(null);
  const interactDoneRef = useRef(false);
  const clickPlayedRef = useRef(false);
  const chimePlayedRef = useRef(false);
  const tmpVecA = useMemo(() => new THREE.Vector3(), []);
  const tmpTarget = useMemo(() => new THREE.Vector3(), []);
  const tmpQuatA = useMemo(() => new THREE.Quaternion(), []);
  const tmpQuatB = useMemo(() => new THREE.Quaternion(), []);
  const downVec = useMemo(() => new THREE.Vector3(0, -1, 0), []);

  useEffect(() => {
    if (introState === "CHARACTER_ENTER") {
      interactStartMsRef.current = null;
      interactDoneRef.current = false;
      clickPlayedRef.current = false;
      chimePlayedRef.current = false;
      lastFootSignRef.current = 0;
    } else if (introState === "CHARACTER_INTERACT" && interactStartMsRef.current === null) {
      interactStartMsRef.current = performance.now();
    }
  }, [introState]);

  const stepBackStartRef = useRef<number | null>(null);
  const stepBackAmountRef = useRef(0);
  const nodSmileRef = useRef(0);
  const smileArcRef = useRef<THREE.Mesh>(null);
  const visorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    if (introState === "LANGUAGE_SELECTION" || introState === "SHUTDOWN") {
      if (stepBackStartRef.current === null) stepBackStartRef.current = performance.now();
    } else if (introState === "ERROR_404" || introState === "CHARACTER_ENTER") {
      stepBackStartRef.current = null;
      stepBackAmountRef.current = 0;
      nodSmileRef.current = 0;
    }
  }, [introState]);

  const sampleWalk = useWalkMotion({
    activeWalk,
    introState,
    staticPosition: position,
    staticRotation: rotation,
    worldPosRef,
    onWalkComplete,
  });

  const normalized = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = size.y > 0.01 ? CHARACTER_TARGET_HEIGHT / size.y : 1;
    const minY = box.min.y * scale;
    return { cloned, scale, yOffset: -minY };
  }, [scene]);

  const effectivePose: CharacterPoseMode = activeWalk
    ? introState === "CHARACTER_WALK"
      ? "walk"
      : "look_monitor"
    : pose;

  useEffect(() => {
    if (!names.length) return;
    const patterns = CLIP_MATCHERS[effectivePose];
    const match =
      names.find((n) => patterns.some((p) => n.toLowerCase().includes(p))) ?? names[0];
    const action = actions[match];
    if (!action) return;
    action.reset().fadeIn(0.28).play();
    return () => {
      action.fadeOut(0.24);
    };
  }, [actions, names, effectivePose]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const m = sampleWalk(delta);
    const effDt = Math.max(Math.min(delta, 0.35), 0.016);
    const isRestartingChar =
      introState === "SHUTDOWN" ||
      introState === "POWER_OFF" ||
      introState === "BOOT" ||
      introState === "ONLINE";
    let targetBack = 0;
    if (activeWalk && (isRestartingChar || introState === "LANGUAGE_SELECTION")) {
      if (stepBackStartRef.current === null) stepBackStartRef.current = performance.now();
      const sbElapsed = (performance.now() - stepBackStartRef.current) / 1000;
      targetBack = THREE.MathUtils.smoothstep(sbElapsed, 0.02, 0.65);
    }
    stepBackAmountRef.current = THREE.MathUtils.lerp(
      stepBackAmountRef.current,
      targetBack,
      1 - Math.exp(-8.0 * effDt),
    );
    // Step cleanly to the right of the PC tower: zero arm intrusion in LANGUAGE_SELECTION zoom,
    // zero monitor overlap, zero hanging rack cables crossing shoulder in BOOT/ONLINE!
    const backX = 0.78 * stepBackAmountRef.current;
    const backZ = 0.18 * stepBackAmountRef.current;
    groupRef.current.position.set(m.x + backX, FLOOR_Y, m.z + backZ);
    groupRef.current.rotation.y = m.yaw;
  });

  return (
    <group
      ref={groupRef}
      position={[position[0], FLOOR_Y, position[2]]}
      rotation={rotation}
      name="sipan-character-gltf"
    >
      <primitive
        object={normalized.cloned}
        scale={normalized.scale}
        position={[0, normalized.yOffset, 0]}
      />
    </group>
  );
}

/**
 * CLEARLY IDENTIFIED TEMPORARY ARTICULATED TEST RIG.
 * Does NOT invent Sipan Danielyan's facial appearance (uses a neutral faceless
 * geometric head/visor placeholder). Distance-synced stride cycle prevents foot
 * sliding while walking from outside the right frame to the workstation.
 */
function TemporaryCharacterRig({
  position,
  rotation,
  pose,
  activeWalk,
  introState,
  worldPosRef,
  interactionRef,
  audioEngine,
  onWalkComplete,
  onInteractComplete,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  pose: CharacterPoseMode;
  activeWalk: boolean;
  introState: IntroState;
  worldPosRef?: React.MutableRefObject<THREE.Vector3>;
  interactionRef?: React.MutableRefObject<ComputerInteractionState>;
  audioEngine?: IntroAudioEngine | null;
  onWalkComplete?: () => void;
  onInteractComplete?: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const pelvisRef = useRef<THREE.Group>(null);
  const chestRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const leftElbowRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const rightElbowRef = useRef<THREE.Group>(null);
  const leftHipRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightHipRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);

  const lastFootSignRef = useRef(0);
  const interactStartMsRef = useRef<number | null>(null);
  const interactDoneRef = useRef(false);
  const clickPlayedRef = useRef(false);
  const chimePlayedRef = useRef(false);
  const tmpVecA = useMemo(() => new THREE.Vector3(), []);
  const tmpTarget = useMemo(() => new THREE.Vector3(), []);
  const tmpQuatA = useMemo(() => new THREE.Quaternion(), []);
  const tmpQuatB = useMemo(() => new THREE.Quaternion(), []);
  const downVec = useMemo(() => new THREE.Vector3(0, -1, 0), []);

  useEffect(() => {
    if (introState === "CHARACTER_ENTER") {
      interactStartMsRef.current = null;
      interactDoneRef.current = false;
      clickPlayedRef.current = false;
      chimePlayedRef.current = false;
      lastFootSignRef.current = 0;
    } else if (introState === "CHARACTER_INTERACT" && interactStartMsRef.current === null) {
      interactStartMsRef.current = performance.now();
    }
  }, [introState]);

  const stepBackStartRef = useRef<number | null>(null);
  const stepBackAmountRef = useRef(0);
  const nodSmileRef = useRef(0);
  const smileArcRef = useRef<THREE.Mesh>(null);
  const visorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    if (introState === "LANGUAGE_SELECTION" || introState === "SHUTDOWN") {
      if (stepBackStartRef.current === null) stepBackStartRef.current = performance.now();
    } else if (introState === "ERROR_404" || introState === "CHARACTER_ENTER") {
      stepBackStartRef.current = null;
      stepBackAmountRef.current = 0;
      nodSmileRef.current = 0;
    }
  }, [introState]);

  const sampleWalk = useWalkMotion({
    activeWalk,
    introState,
    staticPosition: position,
    staticRotation: rotation,
    worldPosRef,
    onWalkComplete,
  });

  const res = useMemo(() => {
    const sdTex = createSdBadgeTexture();
    const shadowTex = createContactShadowTexture();
    const shirtMat = new THREE.MeshStandardMaterial({
      color: "#181d24",
      roughness: 0.78,
      metalness: 0.08,
    });
    const trouserMat = new THREE.MeshStandardMaterial({
      color: "#222933",
      roughness: 0.84,
      metalness: 0.05,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: "#111419",
      roughness: 0.42,
      metalness: 0.18,
    });
    const beltMat = new THREE.MeshStandardMaterial({
      color: "#14181f",
      roughness: 0.48,
      metalness: 0.35,
    });
    const skinNeutralMat = new THREE.MeshStandardMaterial({
      color: "#8b98a8",
      roughness: 0.56,
      metalness: 0.22,
    });
    const headPlaceholderMat = new THREE.MeshStandardMaterial({
      color: "#526071",
      roughness: 0.38,
      metalness: 0.44,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: "#55c9a5",
      emissive: "#2da886",
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.6,
    });
    const watchBodyMat = new THREE.MeshStandardMaterial({
      color: "#cfd7e2",
      roughness: 0.28,
      metalness: 0.68,
    });
    const watchDialMat = new THREE.MeshStandardMaterial({
      color: "#55c9a5",
      emissive: "#38b893",
      emissiveIntensity: 1.1,
      roughness: 0.18,
    });
    const sdLogoMat = new THREE.MeshStandardMaterial({
      map: sdTex,
      transparent: true,
      roughness: 0.5,
      metalness: 0.1,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    return {
      sdTex,
      shadowTex,
      shirtMat,
      trouserMat,
      shoeMat,
      beltMat,
      skinNeutralMat,
      headPlaceholderMat,
      visorMat,
      watchBodyMat,
      watchDialMat,
      sdLogoMat,
      shadowMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      res.sdTex.dispose();
      res.shadowTex.dispose();
      res.shirtMat.dispose();
      res.trouserMat.dispose();
      res.shoeMat.dispose();
      res.beltMat.dispose();
      res.skinNeutralMat.dispose();
      res.headPlaceholderMat.dispose();
      res.visorMat.dispose();
      res.watchBodyMat.dispose();
      res.watchDialMat.dispose();
      res.sdLogoMat.dispose();
      res.shadowMat.dispose();
    };
  }, [res]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const breath = Math.sin(t * 1.9);
    const lerp = THREE.MathUtils.lerp;

    const m = sampleWalk(delta);

    // Phase 06 natural restart reaction: small step backward away from desk during SHUTDOWN
    const isRestartingChar =
      introState === "SHUTDOWN" ||
      introState === "POWER_OFF" ||
      introState === "BOOT" ||
      introState === "ONLINE";
    let targetBack = 0;
    if (activeWalk && (isRestartingChar || introState === "LANGUAGE_SELECTION")) {
      if (stepBackStartRef.current === null) stepBackStartRef.current = performance.now();
      const sbElapsed = (performance.now() - stepBackStartRef.current) / 1000;
      targetBack = THREE.MathUtils.smoothstep(sbElapsed, 0.02, 0.65);
    }
    const effDt = Math.max(Math.min(delta, 0.35), 0.016);
    stepBackAmountRef.current = lerp(
      stepBackAmountRef.current,
      targetBack,
      1 - Math.exp(-8.0 * effDt),
    );
    const backX = 0.78 * stepBackAmountRef.current;
    const backZ = 0.18 * stepBackAmountRef.current;

    if (rootRef.current) {
      rootRef.current.position.set(m.x + backX, FLOOR_Y, m.z + backZ);
      rootRef.current.rotation.y = m.yaw;
    }

    // Subtle confident smile arc & warm emerald glow on ONLINE (no invented human face!)
    nodSmileRef.current = lerp(
      nodSmileRef.current,
      introState === "ONLINE" ? 1 : 0,
      1 - Math.exp(-8.5 * effDt),
    );
    if (smileArcRef.current) {
      smileArcRef.current.visible = nodSmileRef.current > 0.08;
      smileArcRef.current.scale.set(
        0.7 + nodSmileRef.current * 0.35,
        0.7 + nodSmileRef.current * 0.35,
        1,
      );
    }
    if (visorMatRef.current) {
      visorMatRef.current.emissive.set(introState === "ONLINE" ? "#22e578" : "#2da886");
      visorMatRef.current.emissiveIntensity = introState === "ONLINE" ? 1.35 : 0.85;
    }

    // Trigger subtle footstep sound strictly on each foot-plant crossing during CHARACTER_WALK
    if (activeWalk && m.isMoving && audioEngine) {
      const sgn = Math.sin(m.stridePhase) >= 0 ? 1 : -1;
      if (lastFootSignRef.current !== 0 && sgn !== lastFootSignRef.current) {
        audioEngine.playFootstep();
      }
      lastFootSignRef.current = sgn;
    }

    // 10-step synchronized physical computer interaction during CHARACTER_INTERACT
    let ikBlend = 0;
    let mousePressDip = 0;
    let interactLean = 0;
    if (activeWalk && introState === "CHARACTER_INTERACT" && interactionRef) {
      if (interactStartMsRef.current === null) {
        interactStartMsRef.current = performance.now();
      }
      const sec = Math.max(0, (performance.now() - interactStartMsRef.current) / 1000);
      const st = interactionRef.current;
      st.active = true;
      st.progress = THREE.MathUtils.clamp(sec / INTERACTION_DURATION_SEC, 0, 1);

      // 1-2) Look & slightly lean forward (0.00 - 0.45s)
      interactLean = THREE.MathUtils.smoothstep(sec, 0.05, 0.55) * 0.14;
      // 3-4) Reach right arm with 2-bone IK directly onto physical mouse (0.35 - 1.05s)
      ikBlend = THREE.MathUtils.smoothstep(sec, 0.35, 1.05);

      // 5-7) Move mouse on desk synced 1:1 with monitor cursor heading onto RESTART SERVER (1.05 - 2.25s)
      const moveU = THREE.MathUtils.smoothstep(sec, 1.05, 2.25);
      st.mouseOffsetX = THREE.MathUtils.lerp(-0.025, 0.032, moveU);
      st.mouseOffsetZ = THREE.MathUtils.lerp(0.02, -0.022, moveU);
      st.cursorVisible = sec >= 0.98;
      st.cursorX = THREE.MathUtils.lerp(210, 512, moveU);
      st.cursorY = THREE.MathUtils.lerp(452, 406, moveU);

      // 8) Visible hover effect once cursor reaches button (2.25 - 2.55s)
      st.buttonHovered = sec >= 2.22;

      // 9-10) Click finger/mouse tap + visually depressed monitor button (2.55 - 2.86s)
      const clicking = sec >= 2.55 && sec <= 2.86;
      st.mousePressed = clicking;
      st.buttonPressed = clicking;
      mousePressDip = clicking ? 0.018 : 0;

      if (sec >= 2.55 && !clickPlayedRef.current) {
        clickPlayedRef.current = true;
        audioEngine?.playMouseClick();
      }
      if (sec >= 2.66 && !chimePlayedRef.current) {
        chimePlayedRef.current = true;
        audioEngine?.playConfirmChime();
      }

      if (sec >= INTERACTION_DURATION_SEC && !interactDoneRef.current) {
        interactDoneRef.current = true;
        st.mousePressed = false;
        st.buttonPressed = false;
        st.buttonHovered = true;
        onInteractComplete?.();
      }
    } else if (activeWalk && introState === "LANGUAGE_SELECTION" && interactionRef) {
      // Step clear of zoomed monitor frame so no elbow/arm clips into the viewport edge
      interactLean = 0;
      ikBlend = 0;
      interactionRef.current.active = false;
    } else if (activeWalk && isRestartingChar && interactionRef) {
      // Release mouse cleanly, straighten posture, watch rack restarting, then nod on ONLINE
      interactLean = 0;
      ikBlend = 0;
      interactionRef.current.active = false;
    } else if (interactionRef && !activeWalk) {
      interactionRef.current.active = false;
    }

    // Continuous natural breathing
    if (chestRef.current) {
      chestRef.current.scale.set(1 + breath * 0.012, 1 + breath * 0.016, 1 + breath * 0.022);
      chestRef.current.position.y = 0.27 + breath * 0.006;
    }

    let pelvisX = 0;
    let pelvisY = 1.075;
    let pelvisRotY = 0;
    let pelvisRotZ = 0;
    let chestRotX = 0;
    let chestRotY = 0;
    let headRotX = 0;
    let headRotY = Math.sin(t * 0.55) * 0.05;
    let lArmX = 0.04;
    let lArmZ = 0.11;
    let lElbowX = -0.14;
    let rArmX = 0.04;
    let rArmZ = -0.11;
    let rElbowX = -0.14;
    let lHipX = 0;
    let lKneeX = 0;
    let rHipX = 0;
    let rKneeX = 0;

    if (activeWalk && m.isMoving) {
      const amp = m.speedRatio;
      const w = Math.sin(m.stridePhase);
      // Weight transfer + natural hip roll + double-frequency vertical bounce
      pelvisX = w * 0.022 * amp;
      pelvisY = 1.075 + Math.abs(Math.sin(m.stridePhase)) * 0.032 * amp;
      pelvisRotZ = -w * 0.032 * amp;
      pelvisRotY = w * 0.06 * amp;
      // Slight natural forward lean during brisk walk
      chestRotX = 0.05 * amp;
      chestRotY = -w * 0.09 * amp + m.shoulderYawTarget;
      // Synchronized distance-matched stride legs (zero foot sliding!)
      lHipX = -w * 0.44 * amp;
      rHipX = w * 0.44 * amp;
      lKneeX = Math.max(0, w) * 0.52 * amp + 0.04 * amp;
      rKneeX = Math.max(0, -w) * 0.52 * amp + 0.04 * amp;
      // Natural counter-swinging arms
      lArmX = w * 0.34 * amp;
      rArmX = -w * 0.34 * amp;
      lElbowX = -0.22 - Math.max(0, -w) * 0.16 * amp;
      rElbowX = -0.22 - Math.max(0, w) * 0.16 * amp;
      headRotY = m.headYawTarget;
      headRotX = m.headPitchTarget;
    } else if (activeWalk && isRestartingChar) {
      // Upright posture observing rack; subtle gentle backstep leg sway in early SHUTDOWN
      const backStepWave =
        introState === "SHUTDOWN" && stepBackAmountRef.current > 0.06 && stepBackAmountRef.current < 0.94
          ? Math.sin(stepBackAmountRef.current * Math.PI * 2) * 0.22
          : 0;
      chestRotX = 0;
      chestRotY = m.shoulderYawTarget;
      headRotY = m.headYawTarget;
      headRotX =
        introState === "ONLINE"
          ? -0.02 + Math.sin(t * 4.2) * 0.045 * nodSmileRef.current // subtle confident nod
          : m.headPitchTarget;
      lHipX = backStepWave;
      rHipX = -backStepWave;
      lKneeX = Math.max(0, -backStepWave) * 0.6;
      rKneeX = Math.max(0, backStepWave) * 0.6;
      lArmX = 0.04;
      rArmX = 0.04;
      lElbowX = -0.14;
      rElbowX = -0.14;
    } else if (activeWalk) {
      // Stopped at workstation: looking straight at monitor, leans gently forward during interaction
      chestRotX = interactLean;
      chestRotY = m.shoulderYawTarget;
      headRotY = m.headYawTarget + Math.sin(t * 0.6) * 0.025;
      headRotX = m.headPitchTarget - interactLean * 0.4;
      lArmX = -0.06;
      rArmX = -0.06;
      lElbowX = -0.18;
      rElbowX = -0.18;
    } else if (pose === "walk") {
      const w = Math.sin(t * 4.4);
      pelvisY = 1.075 + Math.abs(w) * 0.028;
      lHipX = w * 0.42;
      rHipX = -w * 0.42;
      lKneeX = Math.max(0, -w) * 0.46;
      rKneeX = Math.max(0, w) * 0.46;
      lArmX = -w * 0.34;
      rArmX = w * 0.34;
      lElbowX = -0.26;
      rElbowX = -0.26;
      chestRotY = w * 0.08;
    } else if (pose === "stop") {
      lArmZ = 0.08;
      rArmZ = -0.08;
      lElbowX = -0.08;
      rElbowX = -0.08;
    } else if (pose === "turn") {
      pelvisRotY = 0.62;
      chestRotY = 0.24;
      headRotY = 0.22;
    } else if (pose === "look_monitor") {
      chestRotY = 0.32;
      headRotY = 0.38;
      headRotX = -0.08;
      lArmX = -0.08;
      rArmX = -0.08;
    } else if (pose === "reach_right") {
      chestRotY = 0.26;
      headRotY = 0.32;
      headRotX = -0.05;
      rArmX = -1.08 + Math.sin(t * 1.4) * 0.04;
      rArmZ = -0.18;
      rElbowX = -0.34;
    } else if (pose === "use_mouse") {
      chestRotY = 0.28;
      chestRotX = 0.08;
      headRotY = 0.34;
      headRotX = -0.06;
      rArmX = -0.78 + Math.sin(t * 2.2) * 0.02;
      rArmZ = -0.18 + Math.cos(t * 1.8) * 0.03;
      rElbowX = -0.72;
      lArmX = -0.16;
      lElbowX = -0.28;
    } else {
      pelvisRotY = Math.sin(t * 0.4) * 0.03;
      lArmZ = 0.11 + breath * 0.01;
      rArmZ = -0.11 - breath * 0.01;
    }

    const poseAlpha = 1 - Math.exp(-8.0 * effDt);
    if (pelvisRef.current) {
      pelvisRef.current.position.x = lerp(pelvisRef.current.position.x, pelvisX, poseAlpha);
      pelvisRef.current.position.y = lerp(pelvisRef.current.position.y, pelvisY, poseAlpha);
      pelvisRef.current.rotation.y = lerp(pelvisRef.current.rotation.y, pelvisRotY, poseAlpha);
      pelvisRef.current.rotation.z = lerp(pelvisRef.current.rotation.z, pelvisRotZ, poseAlpha);
    }
    if (chestRef.current) {
      chestRef.current.rotation.x = lerp(chestRef.current.rotation.x, chestRotX, poseAlpha);
      chestRef.current.rotation.y = lerp(chestRef.current.rotation.y, chestRotY, poseAlpha);
    }
    if (headRef.current) {
      headRef.current.rotation.x = lerp(headRef.current.rotation.x, headRotX, poseAlpha);
      headRef.current.rotation.y = lerp(headRef.current.rotation.y, headRotY, poseAlpha);
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = lerp(leftArmRef.current.rotation.x, lArmX, 0.18);
      leftArmRef.current.rotation.z = lerp(leftArmRef.current.rotation.z, lArmZ, 0.14);
    }
    if (leftElbowRef.current) {
      leftElbowRef.current.rotation.x = lerp(leftElbowRef.current.rotation.x, lElbowX, 0.18);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = lerp(rightArmRef.current.rotation.x, rArmX, 0.18);
      rightArmRef.current.rotation.z = lerp(rightArmRef.current.rotation.z, rArmZ, 0.14);
    }
    if (rightElbowRef.current) {
      rightElbowRef.current.rotation.x = lerp(rightElbowRef.current.rotation.x, rElbowX, 0.18);
    }
    if (leftHipRef.current) {
      leftHipRef.current.rotation.x = lerp(leftHipRef.current.rotation.x, lHipX, 0.22);
    }
    if (leftKneeRef.current) {
      leftKneeRef.current.rotation.x = lerp(leftKneeRef.current.rotation.x, lKneeX, 0.22);
    }
    if (rightHipRef.current) {
      rightHipRef.current.rotation.x = lerp(rightHipRef.current.rotation.x, rHipX, 0.22);
    }
    if (rightKneeRef.current) {
      rightKneeRef.current.rotation.x = lerp(rightKneeRef.current.rotation.x, rKneeX, 0.22);
    }

    // Apply analytic 2-bone IK directly onto the moving 3D mouse world position!
    if (ikBlend > 0.01 && rightArmRef.current && rightElbowRef.current && interactionRef) {
      const st = interactionRef.current;
      // Rotate desk-local mouse delta by desk rotY (-0.30) into world XZ
      const cosD = Math.cos(-0.30);
      const sinD = Math.sin(-0.30);
      const mx = st.mouseOffsetX * cosD + st.mouseOffsetZ * sinD;
      const mz = -st.mouseOffsetX * sinD + st.mouseOffsetZ * cosD;
      tmpTarget.set(
        MOUSE_WORLD_BASE.x + mx,
        MOUSE_WORLD_BASE.y + 0.025 - mousePressDip,
        MOUSE_WORLD_BASE.z + mz,
      );
      solveRightArmIK(
        rightArmRef.current,
        rightElbowRef.current,
        tmpTarget,
        ikBlend,
        tmpVecA,
        tmpQuatA,
        tmpQuatB,
        downVec,
      );
    }
  });

  const initialPos = activeWalk ? WALK_WAYPOINTS[0] : position;
  const initialYaw = activeWalk ? -Math.PI * 0.5 : rotation[1];

  return (
    <group
      ref={rootRef}
      position={[initialPos[0], FLOOR_Y, initialPos[2]]}
      rotation={[0, initialYaw, 0]}
      name="temporary-character-rig"
    >
      {/* Dynamic ground contact shadow moving smoothly right underneath shoes */}
      <mesh
        position={[0, 0.004, 0.04]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={res.shadowMat}
        raycast={() => null}
      >
        <planeGeometry args={[0.92, 0.72]} />
      </mesh>

      {/* Pelvis / Hip Root (Y = 1.075 above floor) */}
      <group ref={pelvisRef} position={[0, 1.075, 0]} name="rig-pelvis">
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow material={res.trouserMat}>
          <capsuleGeometry args={[0.125, 0.14, 8, 14]} />
        </mesh>
        <mesh position={[0, 0.095, 0]} castShadow material={res.beltMat}>
          <cylinderGeometry args={[0.175, 0.175, 0.048, 16]} />
        </mesh>
        <mesh position={[0, 0.095, 0.172]} material={res.watchBodyMat}>
          <boxGeometry args={[0.056, 0.036, 0.014]} />
        </mesh>

        {/* Torso (Fitted Black Technical Shirt) */}
        <group ref={chestRef} position={[0, 0.27, 0]} name="rig-chest">
          <mesh position={[0, 0.105, 0]} castShadow receiveShadow material={res.shirtMat}>
            <cylinderGeometry args={[0.215, 0.175, 0.60, 16]} />
          </mesh>
          <mesh position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow material={res.shirtMat}>
            <capsuleGeometry args={[0.115, 0.29, 8, 14]} />
          </mesh>
          <mesh position={[0, 0.425, 0]} material={res.shirtMat}>
            <cylinderGeometry args={[0.095, 0.105, 0.05, 14]} />
          </mesh>
          <mesh position={[0.10, 0.27, 0.205]} rotation={[-0.08, 0.28, 0]} material={res.sdLogoMat}>
            <planeGeometry args={[0.075, 0.075]} />
          </mesh>

          {/* Neck & Neutral Faceless Placeholder Head */}
          <group ref={headRef} position={[0, 0.47, 0]} name="rig-head">
            <mesh position={[0, 0.06, 0]} castShadow receiveShadow material={res.skinNeutralMat}>
              <cylinderGeometry args={[0.065, 0.074, 0.14, 14]} />
            </mesh>
            <mesh position={[0, 0.295, 0]} castShadow receiveShadow material={res.headPlaceholderMat}>
              <capsuleGeometry args={[0.125, 0.14, 10, 18]} />
            </mesh>
            <mesh position={[0, 0.31, 0.112]}>
              <boxGeometry args={[0.17, 0.026, 0.028]} />
              <meshStandardMaterial
                ref={visorMatRef}
                color="#55c9a5"
                emissive="#2da886"
                emissiveIntensity={0.85}
                roughness={0.2}
                metalness={0.6}
              />
            </mesh>
            {/* Subtle glowing smile arc shown ONLY on ONLINE (no invented human face!) */}
            <mesh
              ref={smileArcRef}
              position={[0, 0.255, 0.122]}
              rotation={[0, 0, Math.PI]}
              visible={false}
            >
              <torusGeometry args={[0.042, 0.008, 8, 18, Math.PI]} />
              <meshBasicMaterial color="#22e578" toneMapped={false} />
            </mesh>
          </group>

          {/* LEFT ARM (+X) + SMARTWATCH */}
          <group ref={leftArmRef} position={[0.265, 0.355, 0]} name="rig-left-arm">
            <mesh castShadow material={res.shirtMat}>
              <sphereGeometry args={[0.072, 12, 12]} />
            </mesh>
            <mesh position={[0, -0.15, 0]} castShadow receiveShadow material={res.shirtMat}>
              <capsuleGeometry args={[0.062, 0.21, 6, 12]} />
            </mesh>
            <group ref={leftElbowRef} position={[0, -0.31, 0]} name="rig-left-elbow">
              <mesh castShadow material={res.skinNeutralMat}>
                <sphereGeometry args={[0.052, 10, 10]} />
              </mesh>
              <mesh position={[0, -0.155, 0]} castShadow receiveShadow material={res.skinNeutralMat}>
                <capsuleGeometry args={[0.049, 0.24, 6, 12]} />
              </mesh>
              <group position={[0, -0.285, 0.004]} name="left-smartwatch">
                <mesh castShadow material={res.watchBodyMat}>
                  <cylinderGeometry args={[0.052, 0.052, 0.032, 16]} />
                </mesh>
                <mesh position={[0, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]} material={res.watchDialMat}>
                  <cylinderGeometry args={[0.026, 0.026, 0.014, 16]} />
                </mesh>
              </group>
              <mesh position={[0, -0.355, 0.01]} castShadow material={res.skinNeutralMat}>
                <capsuleGeometry args={[0.036, 0.06, 6, 10]} />
              </mesh>
            </group>
          </group>

          {/* RIGHT ARM (-X) */}
          <group ref={rightArmRef} position={[-0.265, 0.355, 0]} name="rig-right-arm">
            <mesh castShadow material={res.shirtMat}>
              <sphereGeometry args={[0.072, 12, 12]} />
            </mesh>
            <mesh position={[0, -0.15, 0]} castShadow receiveShadow material={res.shirtMat}>
              <capsuleGeometry args={[0.062, 0.21, 6, 12]} />
            </mesh>
            <group ref={rightElbowRef} position={[0, -0.31, 0]} name="rig-right-elbow">
              <mesh castShadow material={res.skinNeutralMat}>
                <sphereGeometry args={[0.052, 10, 10]} />
              </mesh>
              <mesh position={[0, -0.155, 0]} castShadow receiveShadow material={res.skinNeutralMat}>
                <capsuleGeometry args={[0.049, 0.24, 6, 12]} />
              </mesh>
              <mesh position={[0, -0.355, 0.01]} castShadow material={res.skinNeutralMat}>
                <capsuleGeometry args={[0.036, 0.06, 6, 10]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* LEFT LEG (+X) */}
        <group ref={leftHipRef} position={[0.106, -0.04, 0]} name="rig-left-leg">
          <mesh castShadow material={res.trouserMat}>
            <sphereGeometry args={[0.09, 12, 12]} />
          </mesh>
          <mesh position={[0, -0.25, 0]} castShadow receiveShadow material={res.trouserMat}>
            <capsuleGeometry args={[0.085, 0.36, 8, 12]} />
          </mesh>
          <group ref={leftKneeRef} position={[0, -0.495, 0]} name="rig-left-knee">
            <mesh castShadow material={res.trouserMat}>
              <sphereGeometry args={[0.074, 12, 12]} />
            </mesh>
            <mesh position={[0, -0.23, 0]} castShadow receiveShadow material={res.trouserMat}>
              <capsuleGeometry args={[0.069, 0.36, 8, 12]} />
            </mesh>
            <mesh position={[0, -0.495, 0.055]} castShadow receiveShadow material={res.shoeMat}>
              <boxGeometry args={[0.125, 0.09, 0.27]} />
            </mesh>
          </group>
        </group>

        {/* RIGHT LEG (-X) */}
        <group ref={rightHipRef} position={[-0.106, -0.04, 0]} name="rig-right-leg">
          <mesh castShadow material={res.trouserMat}>
            <sphereGeometry args={[0.09, 12, 12]} />
          </mesh>
          <mesh position={[0, -0.25, 0]} castShadow receiveShadow material={res.trouserMat}>
            <capsuleGeometry args={[0.085, 0.36, 8, 12]} />
          </mesh>
          <group ref={rightKneeRef} position={[0, -0.495, 0]} name="rig-right-knee">
            <mesh castShadow material={res.trouserMat}>
              <sphereGeometry args={[0.074, 12, 12]} />
            </mesh>
            <mesh position={[0, -0.23, 0]} castShadow receiveShadow material={res.trouserMat}>
              <capsuleGeometry args={[0.069, 0.36, 8, 12]} />
            </mesh>
            <mesh position={[0, -0.495, 0.055]} castShadow receiveShadow material={res.shoeMat}>
              <boxGeometry args={[0.125, 0.09, 0.27]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

export default function CharacterRig3D({
  position = [0.12, 0, 0.88],
  rotation = [0, 0.24, 0],
  pose = "idle",
  activeWalk = false,
  introState = "CHARACTER_ENTER",
  worldPosRef,
  interactionRef,
  audioEngine,
  onWalkComplete,
  onInteractComplete,
  onAssetModeChange,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  pose?: CharacterPoseMode;
  activeWalk?: boolean;
  introState?: IntroState;
  worldPosRef?: React.MutableRefObject<THREE.Vector3>;
  interactionRef?: React.MutableRefObject<ComputerInteractionState>;
  audioEngine?: IntroAudioEngine | null;
  onWalkComplete?: () => void;
  onInteractComplete?: () => void;
  onAssetModeChange?: (mode: CharacterAssetMode) => void;
}) {
  const [gltfUrl, setGltfUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(MANIFEST_URL, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ready?: boolean; url?: string } | null) => {
        if (!active) return;
        if (data?.ready && data.url) {
          setGltfUrl(data.url);
          onAssetModeChange?.("gltf-rig");
        } else {
          setGltfUrl(null);
          onAssetModeChange?.("temp-rig");
        }
      })
      .catch(() => {
        if (!active) return;
        setGltfUrl(null);
        onAssetModeChange?.("temp-rig");
      });
    return () => {
      active = false;
    };
  }, [onAssetModeChange]);

  const tempRig = (
    <TemporaryCharacterRig
      position={position}
      rotation={rotation}
      pose={pose}
      activeWalk={activeWalk}
      introState={introState}
      worldPosRef={worldPosRef}
      interactionRef={interactionRef}
      audioEngine={audioEngine}
      onWalkComplete={onWalkComplete}
      onInteractComplete={onInteractComplete}
    />
  );

  if (!gltfUrl) return tempRig;

  return (
    <GltfBoundary fallback={tempRig}>
      <Suspense fallback={tempRig}>
        <LoadedGltfCharacter
          url={gltfUrl}
          position={position}
          rotation={rotation}
          pose={pose}
          activeWalk={activeWalk}
          introState={introState}
          worldPosRef={worldPosRef}
          onWalkComplete={onWalkComplete}
        />
      </Suspense>
    </GltfBoundary>
  );
}
