"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import LedBank3D, { type LedInstanceSpec } from "./LedBank3D";
import type { LiveSceneState } from "./ServerRack3D";
import {
  createBrushedMetalTexture,
  createPerfMeshTexture,
  createRaisedFloorMaps,
  createWallPanelMaps,
} from "./textures";

function hashUnit(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function makeTrunkCable(pts: [number, number, number][], radius = 0.022) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, 22, radius, 6, false);
}

export default function ServerRoom3D({
  sceneStateRef,
  lowPower = false,
}: {
  sceneStateRef: React.MutableRefObject<LiveSceneState>;
  lowPower?: boolean;
}) {
  const resources = useMemo(() => {
    const floorMaps = createRaisedFloorMaps();
    const wallMaps = createWallPanelMaps();
    const brushedDark = createBrushedMetalTexture("#202938", 0.075);
    const brushedSteel = createBrushedMetalTexture("#354254", 0.09);
    const perfDoor = createPerfMeshTexture("#18202c", "#080c12", 4, 10);

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorMaps.map,
      roughnessMap: floorMaps.roughnessMap,
      metalness: 0.36,
      roughness: 0.72,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallMaps.map,
      roughnessMap: wallMaps.roughnessMap,
      metalness: 0.28,
      roughness: 0.68,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: "#1b2432",
      metalness: 0.3,
      roughness: 0.76,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: "#151d28",
      metalness: 0.62,
      roughness: 0.46,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      map: brushedSteel,
      metalness: 0.82,
      roughness: 0.34,
    });
    const bgRackMat = new THREE.MeshStandardMaterial({
      map: brushedDark,
      metalness: 0.72,
      roughness: 0.44,
    });
    const bgPerfMat = new THREE.MeshStandardMaterial({
      map: perfDoor,
      metalness: 0.64,
      roughness: 0.52,
    });
    const hvacBodyMat = new THREE.MeshStandardMaterial({
      color: "#2b3646",
      metalness: 0.48,
      roughness: 0.48,
    });
    const lightPanelMat = new THREE.MeshStandardMaterial({
      color: "#f2f7ff",
      emissive: "#dceaff",
      emissiveIntensity: 1.5,
      roughness: 0.15,
      toneMapped: false,
    });
    const cracLedMat = new THREE.MeshStandardMaterial({
      color: "#55c9a5",
      emissive: "#38b893",
      emissiveIntensity: 1.6,
      toneMapped: false,
    });

    // Overhead trunk cables feeding the main hero rack & flanking background racks
    const trunks = [
      {
        geo: makeTrunkCable([
          [-6.2, 2.13, -0.35],
          [-2.2, 2.13, -0.35],
          [-0.98, 2.08, -0.30],
          [-0.94, 1.46, -0.26],
        ], 0.024),
        color: "#2569bf",
      },
      {
        geo: makeTrunkCable([
          [-6.2, 2.13, -0.43],
          [-2.1, 2.13, -0.43],
          [-0.86, 2.07, -0.34],
          [-0.84, 1.46, -0.28],
        ], 0.020),
        color: "#d49b24",
      },
      {
        geo: makeTrunkCable([
          [6.2, 2.13, -0.35],
          [1.2, 2.13, -0.35],
          [-0.72, 2.08, -0.32],
          [-0.75, 1.46, -0.26],
        ], 0.020),
        color: "#c83c3c",
      },
      {
        geo: makeTrunkCable([
          [-6.2, 2.13, -1.72],
          [-2.65, 2.13, -1.72],
          [-2.60, 1.42, -1.70],
        ], 0.022),
        color: "#2569bf",
      },
      {
        geo: makeTrunkCable([
          [6.2, 2.13, -1.78],
          [2.05, 2.13, -1.78],
          [2.00, 1.42, -1.76],
        ], 0.022),
        color: "#1b222c",
      },
    ];

    const trunkMats = trunks.map(
      (t) => new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.56, metalness: 0.16 }),
    );

    // Build background rack LEDs (standby cool cyan-blue blinks so depth reads alive)
    const bgLeds: LedInstanceSpec[] = [];
    let seed = 400;
    const addBgRackLeds = (cx: number, cz: number, rotY: number) => {
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      const localZ = 0.445;
      for (let row = 0; row < 12; row++) {
        const y = -0.95 + row * 0.18;
        const count = lowPower ? 3 : 4;
        for (let c = 0; c < count; c++) {
          const lx = -0.30 + c * (lowPower ? 0.24 : 0.18);
          const wx = cx + lx * cos + localZ * sin;
          const wz = cz - lx * sin + localZ * cos;
          bgLeds.push({
            position: [wx, y, wz],
            scale: [0.024, 0.012, 0.01],
            phase: hashUnit(seed++) * Math.PI * 2,
            freq: 0.65 + hashUnit(seed++) * 1.9,
            burst: hashUnit(seed++),
            shutdownOrder: 0,
            bootOrder: 0,
            isBg: 1,
          });
        }
      }
    };
    addBgRackLeds(-2.65, -1.68, 0.18);
    addBgRackLeds(2.15, -1.82, -0.22);

    return {
      floorMaps,
      wallMaps,
      brushedDark,
      brushedSteel,
      perfDoor,
      floorMat,
      wallMat,
      ceilingMat,
      trimMat,
      steelMat,
      bgRackMat,
      bgPerfMat,
      hvacBodyMat,
      lightPanelMat,
      cracLedMat,
      trunks,
      trunkMats,
      bgLeds,
    };
  }, [lowPower]);

  useEffect(() => {
    return () => {
      resources.floorMaps.dispose();
      resources.wallMaps.dispose();
      resources.brushedDark.dispose();
      resources.brushedSteel.dispose();
      resources.perfDoor.dispose();
      resources.floorMat.dispose();
      resources.wallMat.dispose();
      resources.ceilingMat.dispose();
      resources.trimMat.dispose();
      resources.steelMat.dispose();
      resources.bgRackMat.dispose();
      resources.bgPerfMat.dispose();
      resources.hvacBodyMat.dispose();
      resources.lightPanelMat.dispose();
      resources.cracLedMat.dispose();
      resources.trunks.forEach((t) => t.geo.dispose());
      resources.trunkMats.forEach((m) => m.dispose());
    };
  }, [resources]);

  const ceilingPanels: [number, number, number][] = [
    [-2.8, 2.55, -1.1],
    [0.0, 2.55, -1.1],
    [2.8, 2.55, -1.1],
    [-2.8, 2.55, 0.95],
    [0.0, 2.55, 0.95],
    [2.8, 2.55, 0.95],
  ];

  return (
    <group name="enterprise-server-room">
      {/* Raised Access Floor extended along +Z so portrait mobile never exposes a bottom gap */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.35, 8.0]}
        receiveShadow
        material={resources.floorMat}
        name="raised-access-floor"
      >
        <planeGeometry args={[28, 36]} />
      </mesh>

      {/* Floor Cable Ramp Channel behind hero rack to workstation */}
      <mesh position={[0.1, -1.338, -0.58]} receiveShadow material={resources.trimMat}>
        <boxGeometry args={[2.6, 0.024, 0.24]} />
      </mesh>

      {/* Architectural Walls (dark graphite / blue-gray steel panels) */}
      <mesh position={[0, 0.62, -2.65]} receiveShadow material={resources.wallMat}>
        <planeGeometry args={[16, 4.0]} />
      </mesh>
      {/* Side walls extended to remove any right/left floor seam */}
      <mesh position={[-6.2, 0.62, 1.2]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={resources.wallMat}>
        <planeGeometry args={[12, 4.2]} />
      </mesh>
      <mesh position={[6.2, 0.62, 1.2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={resources.wallMat}>
        <planeGeometry args={[12, 4.2]} />
      </mesh>

      {/* Recessed Wall Plinth / Baseboard */}
      <mesh position={[0, -1.26, -2.61]} material={resources.trimMat}>
        <boxGeometry args={[14, 0.18, 0.08]} />
      </mesh>
      {/* Mid-height architectural wall accent rail */}
      <mesh position={[0, 0.68, -2.625]} material={resources.steelMat}>
        <boxGeometry args={[14, 0.04, 0.03]} />
      </mesh>
      <mesh position={[0, 2.02, -2.62]} material={resources.trimMat}>
        <boxGeometry args={[14, 0.08, 0.06]} />
      </mesh>

      {/* Wall-mounted upper LED architectural light wash strip for crisp Data Center ceiling cue */}
      <mesh position={[0, 1.94, -2.58]} material={resources.lightPanelMat}>
        <boxGeometry args={[10.8, 0.045, 0.025]} />
      </mesh>

      {/* Industrial Ceiling Deck */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 2.60, 6.0]} material={resources.ceilingMat}>
        <planeGeometry args={[28, 32]} />
      </mesh>

      {/* Illuminated Soft-White Overhead LED Ceiling Panels */}
      {ceilingPanels.map(([px, py, pz], idx) => (
        <group key={idx} position={[px, py, pz]}>
          <mesh material={resources.trimMat}>
            <boxGeometry args={[1.68, 0.06, 0.56]} />
          </mesh>
          <mesh position={[0, -0.032, 0]} rotation={[Math.PI / 2, 0, 0]} material={resources.lightPanelMat}>
            <planeGeometry args={[1.56, 0.44]} />
          </mesh>
        </group>
      ))}

      {/* Overhead Suspended Steel Cable Management Trays */}
      {[-0.36, -1.74].map((tz) => (
        <group key={tz} position={[0, 2.12, tz]}>
          <mesh position={[0, 0, -0.14]} material={resources.steelMat}>
            <boxGeometry args={[13.0, 0.055, 0.03]} />
          </mesh>
          <mesh position={[0, 0, 0.14]} material={resources.steelMat}>
            <boxGeometry args={[13.0, 0.055, 0.03]} />
          </mesh>
          {[-5, -3.5, -2, -0.5, 1, 2.5, 4, 5.5].map((rx) => (
            <mesh key={rx} position={[rx, -0.015, 0]} material={resources.steelMat}>
              <boxGeometry args={[0.04, 0.02, 0.30]} />
            </mesh>
          ))}
          {/* Threaded ceiling hangers */}
          {[-4.2, -1.4, 1.4, 4.2].map((hx) => (
            <mesh key={hx} position={[hx, 0.25, 0]} material={resources.steelMat}>
              <cylinderGeometry args={[0.012, 0.012, 0.48, 6]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Overhead Trunk Cable Bundles into Main & Background Racks */}
      {resources.trunks.map((trunk, idx) => (
        <mesh key={idx} geometry={trunk.geo} material={resources.trunkMats[idx]} />
      ))}

      {/* Wall-Mounted Electrical Distribution / Breaker Panel (Back Left) */}
      <group position={[-4.05, 0.52, -2.55]} name="electrical-panel">
        <mesh castShadow material={resources.hvacBodyMat}>
          <boxGeometry args={[0.88, 1.24, 0.18]} />
        </mesh>
        <mesh position={[0, 0, 0.095]} material={resources.steelMat}>
          <boxGeometry args={[0.78, 1.12, 0.02]} />
        </mesh>
        {/* Handle & breaker warning badge */}
        <mesh position={[0.28, 0, 0.115]} material={resources.trimMat}>
          <boxGeometry args={[0.04, 0.18, 0.028]} />
        </mesh>
        <mesh position={[-0.12, 0.34, 0.11]}>
          <boxGeometry args={[0.24, 0.12, 0.012]} />
          <meshStandardMaterial color="#d49b24" roughness={0.45} metalness={0.18} />
        </mesh>
        {/* Power conduits running up to ceiling tray & down to floor */}
        {[-0.22, 0, 0.22].map((cx) => (
          <mesh key={cx} position={[cx, 1.15, -0.02]} material={resources.steelMat}>
            <cylinderGeometry args={[0.022, 0.022, 1.16, 8]} />
          </mesh>
        ))}
        <mesh position={[0, -1.26, -0.02]} material={resources.steelMat}>
          <cylinderGeometry args={[0.032, 0.032, 1.32, 8]} />
        </mesh>
      </group>

      {/* Precision CRAC / HVAC Cooling Unit (Back Right) */}
      <group position={[3.65, -0.02, -2.26]} name="hvac-cooling-unit">
        <mesh receiveShadow material={resources.hvacBodyMat}>
          <boxGeometry args={[1.18, 2.66, 0.68]} />
        </mesh>
        {/* Lower intake louver bank */}
        {[-0.95, -0.82, -0.69, -0.56, -0.43, -0.30].map((ly) => (
          <mesh key={ly} position={[0, ly, 0.345]} rotation={[0.28, 0, 0]} material={resources.trimMat}>
            <boxGeometry args={[0.96, 0.06, 0.03]} />
          </mesh>
        ))}
        {/* Upper discharge louver bank */}
        {[0.58, 0.72, 0.86, 1.0, 1.14].map((ly) => (
          <mesh key={ly} position={[0, ly, 0.345]} rotation={[-0.25, 0, 0]} material={resources.trimMat}>
            <boxGeometry args={[0.96, 0.065, 0.03]} />
          </mesh>
        ))}
        {/* Digital controller display */}
        <mesh position={[0.28, 0.14, 0.348]} material={resources.cracLedMat}>
          <boxGeometry args={[0.20, 0.09, 0.01]} />
        </mesh>
        <mesh position={[-0.18, 0.14, 0.346]} material={resources.trimMat}>
          <boxGeometry args={[0.42, 0.16, 0.015]} />
        </mesh>
        {/* Insulated return pipe up to ceiling */}
        <mesh position={[0.38, 1.98, -0.1]} material={resources.steelMat}>
          <cylinderGeometry args={[0.048, 0.048, 1.35, 10]} />
        </mesh>
      </group>

      {/* Two Flanking Background 42U Server Racks for Data Center Depth */}
      {[
        { pos: [-2.65, 0.02, -1.68] as [number, number, number], rot: [0, 0.18, 0] as [number, number, number] },
        { pos: [2.15, 0.02, -1.82] as [number, number, number], rot: [0, -0.22, 0] as [number, number, number] },
      ].map((rack, idx) => (
        <group key={idx} position={rack.pos} rotation={rack.rot} name={`bg-rack-${idx}`}>
          <mesh position={[0, 0, 0]} receiveShadow material={resources.bgRackMat}>
            <boxGeometry args={[1.04, 2.74, 0.86]} />
          </mesh>
          <mesh position={[0, 0, 0.436]} material={resources.bgPerfMat}>
            <boxGeometry args={[0.88, 2.48, 0.02]} />
          </mesh>
          {/* Side mounting trim */}
          {[-0.47, 0.47].map((sx) => (
            <mesh key={sx} position={[sx, 0, 0.438]} material={resources.steelMat}>
              <boxGeometry args={[0.05, 2.66, 0.024]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Background Rack Blinking Standby LEDs (1 GPU draw call) */}
      <LedBank3D specs={resources.bgLeds} sceneStateRef={sceneStateRef} />
    </group>
  );
}
