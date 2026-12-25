"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { RESTART_TIMELINE, type IntroPhase } from "../controller";
import DesktopComputer3D from "./DesktopComputer3D";
import ServerRack3D, { type LiveSceneState } from "./ServerRack3D";

function CameraAndLights({
  isMobile,
  sceneStateRef,
}: {
  isMobile: boolean;
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
}) {
  const { camera, pointer, size } = useThree();
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keySpotRef = useRef<THREE.SpotLight>(null);
  const rimLeftRef = useRef<THREE.DirectionalLight>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const lookTarget = useMemo(() => new THREE.Vector3(-0.78, -0.02, 0), []);
  const currentLook = useMemo(() => new THREE.Vector3(-0.78, -0.02, 0), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const { phase, restartElapsedMs } = sceneStateRef.current;

    const centered =
      phase === "shutdown" ||
      phase === "power_off" ||
      phase === "booting" ||
      phase === "online" ||
      phase === "scene_fade";

    const aspect = size.height > 0 ? size.width / size.height : 1.77;
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(35 / 2));
    // True rack + desk + PC tower half-span around X ≈ 0.36
    const halfSceneWidth = isMobile ? 2.42 : centered ? 2.55 : 2.9;
    const aspectFitZ = halfSceneWidth / (tanHalfV * Math.max(aspect, 0.36));

    const targetZ = isMobile
      ? Math.min(20.5, Math.max(10.8, aspectFitZ * 1.18))
      : centered
        ? Math.max(5.15, aspectFitZ * 0.92)
        : Math.max(5.75, aspectFitZ);
    const targetXBase = isMobile ? 0.36 : centered ? 0.22 : -0.62;
    const targetYBase = isMobile ? 0.36 : centered ? 0.28 : 0.32;
    lookTarget.set(
      isMobile ? 0.36 : centered ? 0.22 : -0.78,
      isMobile ? -0.14 : -0.02,
      0,
    );

    if (fogRef.current) {
      fogRef.current.near = Math.max(5.2, targetZ - 0.5);
      fogRef.current.far = targetZ + 11.5;
    }

    const px = pointer.x * (isMobile ? 0.08 : 0.22);
    const py = pointer.y * (isMobile ? 0.05 : 0.12);
    const swayX = Math.sin(t * 0.26) * 0.05;
    const swayY = Math.cos(t * 0.20) * 0.025;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetXBase + px + swayX, 0.032);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetYBase + py + swayY, 0.032);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.032);
    currentLook.lerp(lookTarget, 0.035);
    camera.lookAt(currentLook);

    // Dynamic lighting curve across shutdown -> power_off -> booting -> online
    let targetAmbient = 0.34;
    let targetSpot = 28;
    let targetRim = 1.1;

    if (phase === "shutdown") {
      const k = THREE.MathUtils.clamp(1 - restartElapsedMs / 1_400, 0, 1);
      targetAmbient = 0.11 + k * 0.23;
      targetSpot = 7 + k * 21;
      targetRim = 0.45 + k * 0.65;
    } else if (phase === "power_off") {
      targetAmbient = 0.10;
      targetSpot = 6.5;
      targetRim = 0.48;
    } else if (phase === "booting") {
      const p = THREE.MathUtils.clamp(
        (restartElapsedMs - RESTART_TIMELINE.POWER_OFF_END_MS) /
          (RESTART_TIMELINE.BOOT_END_MS - RESTART_TIMELINE.POWER_OFF_END_MS),
        0,
        1,
      );
      targetAmbient = 0.12 + p * 0.28;
      targetSpot = 8 + p * 26;
      targetRim = 0.55 + p * 0.85;
    } else if (phase === "online" || phase === "scene_fade") {
      targetAmbient = 0.42;
      targetSpot = 34;
      targetRim = 1.45;
    }

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(ambientRef.current.intensity, targetAmbient, 0.08);
    }
    if (keySpotRef.current) {
      keySpotRef.current.intensity = THREE.MathUtils.lerp(keySpotRef.current.intensity, targetSpot, 0.08);
    }
    if (rimLeftRef.current) {
      rimLeftRef.current.intensity = THREE.MathUtils.lerp(rimLeftRef.current.intensity, targetRim, 0.08);
    }
  });

  return (
    <>
      <fog ref={fogRef} attach="fog" args={["#030507", 5.2, 17.5]} />
      <ambientLight ref={ambientRef} intensity={0.34} color="#a6b6cc" />
      <spotLight
        ref={keySpotRef}
        position={[2.4, 5.4, 4.8]}
        angle={0.52}
        penumbra={0.68}
        intensity={28}
        color="#d0ddef"
        castShadow
        shadow-mapSize={[isMobile ? 512 : 1024, isMobile ? 512 : 1024]}
        shadow-bias={-0.0003}
      />
      <directionalLight ref={rimLeftRef} position={[-3.8, 2.2, 2.8]} intensity={1.1} color="#8ba6c7" />
      <directionalLight position={[-2.5, 2.6, -4.0]} intensity={1.6} color="#7690b3" />
    </>
  );
}

function WebGLCleanup() {
  const { gl } = useThree();
  useEffect(() => {
    return () => {
      gl.renderLists.dispose();
    };
  }, [gl]);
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
  visibleBootCount: number;
  restartElapsedMs: number;
  restartLocked: boolean;
  onRestartClick: () => void;
}

export default function ServerScene3D({
  phase,
  visibleBootCount,
  restartElapsedMs,
  restartLocked,
  onRestartClick,
}: ServerScene3DProps) {
  const [isMobile, setIsMobile] = useState(false);
  const sceneStateRef = useRef<LiveSceneState>({ phase, restartElapsedMs });
  sceneStateRef.current.phase = phase;
  sceneStateRef.current.restartElapsedMs = restartElapsedMs;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      document.body.style.cursor = "";
    };
  }, []);

  const fallback = (
    <div className="sd-scene-fallback" role="status">
      <p>3D hardware scene unavailable in this browser context.</p>
      {phase === "server_scene" && !restartLocked && (
        <button type="button" className="sd-mon-btn" onClick={onRestartClick}>
          [ RESTART ]
        </button>
      )}
    </div>
  );

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div className="sd-scene-canvas" aria-label="Interactive 3D server rack and desktop monitor scene">
        <Canvas
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={isMobile ? [1, 1.35] : [1, 2]}
          camera={{ position: [isMobile ? 0.36 : -0.62, 0.32, isMobile ? 12.2 : 5.75], fov: 35, near: 0.1, far: 55 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.24,
          }}
        >
          <Environment resolution={128} frames={1}>
            <Lightformer form="rect" intensity={2.0} color="#9cb4d1" position={[0, 4.2, 3.2]} scale={[10, 2.4, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.05} color="#ff3838" position={[-3, 0.8, 2.5]} scale={[2.6, 3.6, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.45} color="#637e9e" position={[4.2, 2.5, -2]} scale={[6, 4.2, 1]} target={[0, 0, 0]} />
          </Environment>

          <CameraAndLights isMobile={isMobile} sceneStateRef={sceneStateRef} />
          <WebGLCleanup />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.35, 0]} receiveShadow>
            <planeGeometry args={[42, 36]} />
            <meshStandardMaterial color="#020305" metalness={0.28} roughness={0.68} />
          </mesh>

          <ContactShadows
            position={[0.15, -1.34, 0.1]}
            opacity={0.62}
            scale={8.5}
            blur={2.4}
            far={2.9}
            color="#000000"
          />

          <ServerRack3D
            position={[-0.74, 0, -0.18]}
            rotation={[0, 0.30, 0]}
            compact={isMobile}
            sceneStateRef={sceneStateRef}
          />

          <DesktopComputer3D
            position={[1.02, 0, 0.22]}
            rotation={[0, -0.32, 0]}
            phase={phase}
            visibleBootCount={visibleBootCount}
            restartElapsedMs={restartElapsedMs}
            restartLocked={restartLocked}
            sceneStateRef={sceneStateRef}
            onRestartClick={onRestartClick}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
