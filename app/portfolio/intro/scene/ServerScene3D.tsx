"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { type IntroPhase, type IntroState, type SelectedLanguage } from "../controller";
import type { IntroAudioEngine } from "../audio";
import DesktopComputer3D from "./DesktopComputer3D";
import MonitorLanguageUI from "./MonitorLanguageUI";
import CharacterRig3D, {
  CHARACTER_TARGET_HEIGHT,
  createIdleInteraction,
  type CharacterAssetMode,
  type CharacterPoseMode,
  type ComputerInteractionState,
} from "./CharacterRig3D";
import ServerRack3D, { type LiveSceneState } from "./ServerRack3D";
import ServerRoom3D from "./ServerRoom3D";

// Exact world-space 27" monitor screen center & rotated basis (desk at [1.06,0,0.22], rotY=-0.30)
const MONITOR_WORLD_CENTER = new THREE.Vector3(0.937, 0.376, 0.077);
const MONITOR_RIGHT = new THREE.Vector3(Math.cos(-0.30), 0, -Math.sin(-0.30)).normalize();
const MONITOR_NORMAL = new THREE.Vector3(Math.sin(-0.30), 0, Math.cos(-0.30)).normalize();
const MONITOR_HALF_W = 0.645;
const MONITOR_HALF_H = 0.3625;

export interface ProjectedMonitorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function CameraRig({
  isMobile,
  isLanguageZoom,
  heroGroupRef,
  sceneStateRef,
  characterWorldPosRef,
  trackCharacter,
  onMonitorRect,
}: {
  isMobile: boolean;
  isLanguageZoom: boolean;
  heroGroupRef: React.RefObject<THREE.Group | null>;
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
  characterWorldPosRef: React.MutableRefObject<THREE.Vector3>;
  trackCharacter: boolean;
  onMonitorRect?: (rect: ProjectedMonitorRect | null) => void;
}) {
  const { camera, pointer, size } = useThree();
  const box = useMemo(() => new THREE.Box3(), []);
  const boxCenter = useMemo(() => new THREE.Vector3(0.18, 0.05, 0.02), []);
  const boxSize = useMemo(() => new THREE.Vector3(3.8, 2.85, 1.3), []);
  const lookTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const currentLook = useMemo(() => new THREE.Vector3(-0.35, 0.06, 0.02), []);
  const measuredRef = useRef(false);
  const cornerVec = useMemo(() => new THREE.Vector3(), []);
  const lastRectKeyRef = useRef("");

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.35);
    const { phase } = sceneStateRef.current;

    if (!measuredRef.current && heroGroupRef.current) {
      box.setFromObject(heroGroupRef.current);
      if (!box.isEmpty()) {
        box.getCenter(boxCenter);
        box.getSize(boxSize);
        measuredRef.current = true;
      }
    }

    const aspect = size.height > 0 ? size.width / size.height : 1.77;
    const vFovRad = THREE.MathUtils.degToRad(36);
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * Math.max(aspect, 0.35);

    // Phase 05: smoothly zoom straight onto the 27" monitor during LANGUAGE_SELECTION
    // using dt-independent exponential damping so it settles crisply in ~0.8s on ALL GPUs.
    if (isLanguageZoom) {
      const distV = (0.725 * 1.48) / (2 * tanHalfV);
      const distH = (1.29 * 1.24) / (2 * tanHalfH);
      const zoomDist = isMobile
        ? Math.max(distV, distH)
        : Math.max(1.56, Math.max(distV, distH));
      const tx = MONITOR_WORLD_CENTER.x + MONITOR_NORMAL.x * zoomDist;
      const ty = MONITOR_WORLD_CENTER.y + 0.008;
      const tz = MONITOR_WORLD_CENTER.z + MONITOR_NORMAL.z * zoomDist;

      const alpha = 1 - Math.exp(-5.2 * Math.max(dt, 0.016));
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, tx, alpha);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, ty, alpha);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, tz, alpha);
      currentLook.lerp(MONITOR_WORLD_CENTER, Math.min(1, alpha * 1.15));

      // Snap cleanly when converged so buttons stay completely stable for clicks/Playwright.
      if (Math.hypot(camera.position.x - tx, camera.position.y - ty, camera.position.z - tz) < 0.015) {
        camera.position.set(tx, ty, tz);
        currentLook.copy(MONITOR_WORLD_CENTER);
      }
      camera.lookAt(currentLook);
      camera.updateMatrixWorld();

      if (onMonitorRect) {
        // Project the 4 corners of the 27" monitor glass onto 2D viewport CSS pixels.
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            cornerVec
              .copy(MONITOR_WORLD_CENTER)
              .addScaledVector(MONITOR_RIGHT, sx * MONITOR_HALF_W);
            cornerVec.y += sy * MONITOR_HALF_H;
            cornerVec.project(camera);
            const px = (cornerVec.x * 0.5 + 0.5) * size.width;
            const py = (-cornerVec.y * 0.5 + 0.5) * size.height;
            minX = Math.min(minX, px);
            maxX = Math.max(maxX, px);
            minY = Math.min(minY, py);
            maxY = Math.max(maxY, py);
          }
        }
        const rect = {
          left: Math.round(minX),
          top: Math.round(minY),
          width: Math.round(maxX - minX),
          height: Math.round(maxY - minY),
        };
        const key = `${rect.left},${rect.top},${rect.width},${rect.height}`;
        if (key !== lastRectKeyRef.current) {
          lastRectKeyRef.current = key;
          onMonitorRect(rect);
        }
      }
      return;
    }

    if (lastRectKeyRef.current !== "") {
      lastRectKeyRef.current = "";
      onMonitorRect?.(null);
    }

    const isRestartPush =
      phase === "shutdown" ||
      phase === "power_off" ||
      phase === "booting" ||
      phase === "online" ||
      phase === "scene_fade";

    const halfW = boxSize.x * 0.5;
    const halfH = boxSize.y * 0.5;
    const halfD = boxSize.z * 0.5;

    // On desktop error_404/server_scene, ERROR 404 occupies the left ~30% strip,
    // so shift target slightly left so the entire rack + PC rig sits cleanly right-of-center!
    const fitPadH = isMobile ? 1.12 : isRestartPush ? 1.08 : 1.24;
    const fitPadV = isMobile ? 1.26 : isRestartPush ? 1.18 : 1.24;

    const dV = (halfH * fitPadV) / tanHalfV;
    const dH = (halfW * fitPadH) / tanHalfH;
    let targetZ = Math.max(dV, dH) + halfD * 0.85;

    if (isMobile) {
      targetZ = Math.min(18.5, Math.max(8.2, targetZ));
    } else if (isRestartPush) {
      // Frame 42U rack, monitor, 3-fan tower AND Sipan standing clear on the right side
      targetZ = Math.max(5.55, targetZ * 0.96);
    } else {
      targetZ = Math.max(5.65, targetZ);
    }

    const offsetShiftX = isMobile ? 0 : isRestartPush ? 0.24 : -1.04;
    // Subtle cinematic tracking while character walks in (keeps rack visible & monitor readable!)
    const trackX =
      trackCharacter && !isMobile
        ? THREE.MathUtils.clamp((characterWorldPosRef.current.x - 1.2) * 0.08, -0.06, 0.14)
        : 0;
    const baseLookX = boxCenter.x + offsetShiftX + trackX;
    const baseLookY = boxCenter.y + (isMobile ? 0.08 : isRestartPush ? -0.02 : -0.02);

    const targetXBase = isMobile ? boxCenter.x : baseLookX + (isRestartPush ? 0.04 : 0.12);
    const targetYBase = baseLookY + (isMobile ? 0.28 : 0.24);

    lookTarget.set(baseLookX, baseLookY, boxCenter.z);

    const px = pointer.x * (isMobile ? 0.06 : 0.18);
    const py = pointer.y * (isMobile ? 0.04 : 0.1);
    const swayX = Math.sin(t * 0.28) * 0.045;
    const swayY = Math.cos(t * 0.22) * 0.02;

    // dt-independent exponential damping so pullback from monitor zoom finishes smoothly on ALL GPUs
    const k = phase === "error_404" ? 5.2 : isRestartPush ? 3.8 : trackCharacter ? 2.4 : 2.8;
    const damp = 1 - Math.exp(-k * Math.max(dt, 0.016));
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetXBase + px + swayX, damp);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetYBase + py + swayY, damp);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, damp);
    currentLook.lerp(lookTarget, damp);
    camera.lookAt(currentLook);
  });

  return null;
}

function AlwaysOnDataCenterLights({ lowPower }: { lowPower: boolean }) {
  // Architectural room lighting is COMPLETELY INDEPENDENT of server power state!
  // Even during shutdown / power_off, every rack, cable, desk, and wall stays clearly lit.
  return (
    <>
      <color attach="background" args={["#182230"]} />
      <fog attach="fog" args={["#182230", 12, 28]} />

      <hemisphereLight args={["#dceaff", "#324359", 1.55]} />
      <ambientLight intensity={0.72} color="#c8dbf2" />

      {/* Main soft-white directional key light casting realistic shadows */}
      <directionalLight
        position={[3.6, 6.2, 5.4]}
        intensity={2.25}
        color="#f0f6ff"
        castShadow
        shadow-mapSize={[lowPower ? 512 : 768, lowPower ? 512 : 768]}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.2}
        shadow-bias={-0.0004}
      />

      {/* Cool blue fill light */}
      <directionalLight position={[-4.8, 2.8, 4.2]} intensity={1.18} color="#98c2f5" />

      {/* Rim light carving brushed metal edges on rack & PC chassis */}
      <directionalLight position={[-1.4, 3.0, -3.6]} intensity={1.45} color="#a8ccf8" />
    </>
  );
}

function disposeMaterial(mat: THREE.Material) {
  const rec = mat as unknown as Record<string, unknown>;
  for (const key of [
    "map",
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "emissiveMap",
    "alphaMap",
    "aoMap",
    "bumpMap",
    "envMap",
  ]) {
    const val = rec[key];
    if (val && typeof val === "object" && "dispose" in val && typeof (val as THREE.Texture).dispose === "function") {
      (val as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

function WebGLCleanup() {
  const { gl, scene } = useThree();
  useEffect(() => {
    return () => {
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && typeof mesh.geometry.dispose === "function") {
          mesh.geometry.dispose();
        }
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m && disposeMaterial(m));
        } else if (mat) {
          disposeMaterial(mat);
        }
      });
      gl.renderLists.dispose();
      gl.dispose();
    };
  }, [gl, scene]);
  return null;
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface ServerScene3DProps {
  phase: IntroPhase;
  introState?: IntroState;
  visibleBootCount: number;
  restartElapsedMs: number;
  restartLocked: boolean;
  showCharacter?: boolean;
  characterWalkActive?: boolean;
  characterPose?: CharacterPoseMode;
  audioEngine?: IntroAudioEngine | null;
  onWalkComplete?: () => void;
  onInteractComplete?: () => void;
  onLanguageSelect?: (locale: SelectedLanguage) => void;
  onCharacterAssetMode?: (mode: CharacterAssetMode) => void;
  onRestartClick: () => void;
}

export default function ServerScene3D({
  phase,
  introState = "ERROR_404",
  visibleBootCount,
  restartElapsedMs,
  restartLocked,
  showCharacter = false,
  characterWalkActive = false,
  characterPose = "idle",
  audioEngine = null,
  onWalkComplete,
  onInteractComplete,
  onLanguageSelect,
  onCharacterAssetMode,
  onRestartClick,
}: ServerScene3DProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [isCompactTouch, setIsCompactTouch] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [monitorRect, setMonitorRect] = useState<ProjectedMonitorRect | null>(null);
  const heroGroupRef = useRef<THREE.Group>(null);
  const characterWorldPosRef = useRef(new THREE.Vector3(2.68, 0, 1.52));
  const interactionRef = useRef<ComputerInteractionState>(createIdleInteraction());
  const sceneStateRef = useRef<LiveSceneState>({ phase, restartElapsedMs });
  sceneStateRef.current.phase = phase;
  sceneStateRef.current.restartElapsedMs = restartElapsedMs;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const mqTouch = window.matchMedia("(max-width: 720px)");
    const sync = () => {
      const mobile = mq.matches;
      setIsMobile(mobile);
      setIsCompactTouch(mqTouch.matches);
      const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 8 : 8;
      setLowPower(mobile || cores <= 4);
    };
    sync();
    mq.addEventListener("change", sync);
    mqTouch.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      mqTouch.removeEventListener("change", sync);
      document.body.style.cursor = "";
    };
  }, []);

  const fallback = (
    <div className="sd-scene-fallback" role="status">
      {introState === "LANGUAGE_SELECTION" && onLanguageSelect ? (
        <MonitorLanguageUI onSelect={onLanguageSelect} variant="fallback" />
      ) : (
        <>
          <p>3D hardware scene unavailable in this browser context.</p>
          {phase === "server_scene" && !restartLocked && (
            <button type="button" className="sd-mon-btn" onClick={onRestartClick}>
              [ ⏻ RESTART SERVER ]
            </button>
          )}
        </>
      )}
    </div>
  );

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div className="sd-scene-canvas" aria-label="Interactive 3D Data Center server rack and workstation scene">
        <Canvas
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={lowPower ? 1 : [1, 1.25]}
          camera={{ position: [isMobile ? 0.16 : -0.46, 0.28, isMobile ? 10.6 : 5.75], fov: 36, near: 0.1, far: 48 }}
          gl={{
            antialias: !lowPower,
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.22,
          }}
        >
          <Environment resolution={lowPower ? 64 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.6} color="#edf4ff" position={[0, 4.4, 1.6]} scale={[12, 3.2, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.7} color="#b4cff5" position={[-4.5, 1.8, 3.0]} scale={[4.5, 4.2, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.85} color="#8fb8ec" position={[4.5, 2.2, -1.8]} scale={[6.5, 4.2, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={0.9} color="#34455d" position={[0, -3, 0]} scale={[14, 14, 1]} target={[0, 0, 0]} />
          </Environment>

          <AlwaysOnDataCenterLights lowPower={lowPower} />
          <CameraRig
            isMobile={isMobile}
            isLanguageZoom={introState === "LANGUAGE_SELECTION"}
            heroGroupRef={heroGroupRef}
            sceneStateRef={sceneStateRef}
            characterWorldPosRef={characterWorldPosRef}
            trackCharacter={characterWalkActive}
            onMonitorRect={setMonitorRect}
          />
          <WebGLCleanup />

          {/* Architectural Enterprise Data Center Interior */}
          <ServerRoom3D sceneStateRef={sceneStateRef} lowPower={lowPower} />

          {!lowPower && (
            <ContactShadows
              position={[0.14, -1.344, 0.05]}
              opacity={0.44}
              scale={9.2}
              blur={2.0}
              far={3.0}
              frames={1}
              color="#070c14"
            />
          )}

          {/* Hero Equipment Bounding Group measured dynamically for clipping-free framing */}
          <group ref={heroGroupRef} name="hero-equipment">
            <ServerRack3D
              position={[-0.86, 0, -0.18]}
              rotation={[0, 0.28, 0]}
              compact={lowPower}
              sceneStateRef={sceneStateRef}
            />

            <DesktopComputer3D
              position={[1.06, 0, 0.22]}
              rotation={[0, -0.30, 0]}
              phase={phase}
              introState={introState}
              visibleBootCount={visibleBootCount}
              restartElapsedMs={restartElapsedMs}
              restartLocked={restartLocked}
              sceneStateRef={sceneStateRef}
              interactionRef={interactionRef}
              onRestartClick={onRestartClick}
            />
          </group>

          {/* Phase 02/03/04 Character Slot */}
          {showCharacter && (
            <CharacterRig3D
              position={[0.12, 0, 0.88]}
              rotation={[0, 0.24, 0]}
              pose={characterPose}
              activeWalk={characterWalkActive}
              introState={introState}
              worldPosRef={characterWorldPosRef}
              interactionRef={interactionRef}
              audioEngine={audioEngine}
              onWalkComplete={onWalkComplete}
              onInteractComplete={onInteractComplete}
              onAssetModeChange={onCharacterAssetMode}
              key={`char-${CHARACTER_TARGET_HEIGHT}`}
            />
          )}
        </Canvas>

        {/* Crisp HTML Language OS Interface projected pixel-exact onto the 27" monitor screen */}
        {introState === "LANGUAGE_SELECTION" && !isCompactTouch && onLanguageSelect && monitorRect && (
          <div
            className="sd-monitor-overlay-slot"
            style={{
              left: `${monitorRect.left}px`,
              top: `${monitorRect.top}px`,
              width: `${monitorRect.width}px`,
              height: `${monitorRect.height}px`,
            }}
          >
            <MonitorLanguageUI onSelect={onLanguageSelect} variant="monitor" />
          </div>
        )}
      </div>
    </SceneErrorBoundary>
  );
}
