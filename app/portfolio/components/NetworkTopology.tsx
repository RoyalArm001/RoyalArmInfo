"use client";

import { memo, useCallback, useMemo, useState } from "react";
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  AlertTriangle,
  Archive,
  Cloud,
  Database,
  Flame,
  Globe,
  Lock,
  Maximize2,
  Monitor,
  Network,
  Pause,
  Play,
  Router,
  Server,
  Shield,
  Wifi,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { TOPOLOGY_DEVICES, TOPOLOGY_LINKS, UI_COPY } from "../data";
import type { Lang, TopologyDevice, TopologyIconKey } from "../types";

const ICON_MAP: Record<TopologyIconKey, typeof Globe> = {
  globe: Globe,
  cloud: Cloud,
  shield: Shield,
  flame: Flame,
  router: Router,
  lock: Lock,
  network: Network,
  wifi: Wifi,
  server: Server,
  database: Database,
  archive: Archive,
  monitor: Monitor,
};

interface NocNodeData extends Record<string, unknown> {
  device: TopologyDevice;
  lang: Lang;
  selected: boolean;
  connected: boolean;
}

type NocFlowNode = Node<NocNodeData, "noc">;

interface PacketEdgeData extends Record<string, unknown> {
  label: string;
  durationSec: number;
  running: boolean;
  active: boolean;
}

type PacketFlowEdge = Edge<PacketEdgeData, "packet">;

const NocNode = memo(function NocNode({ data }: NodeProps<NocFlowNode>) {
  const { device, lang, selected, connected } = data;
  const Icon = ICON_MAP[device.icon];

  const borderClass = selected
    ? "border-[#55C9A5] bg-[#0D1A18] shadow-[0_0_0_1px_rgba(85,201,165,0.35),0_0_24px_rgba(85,201,165,0.18)]"
    : connected
      ? "border-[#55C9A5]/55 bg-[#0C141E]"
      : "border-[#1D2B3D] bg-[#0A1018] hover:border-[#304762]";

  return (
    <div
      className={`group relative min-w-[154px] rounded-[3px] border px-3 py-2.5 transition-all ${borderClass}`}
    >
      <Handle type="target" position={Position.Left} />
      <div className="flex items-start gap-2.5">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border ${
            selected || connected
              ? "border-[#55C9A5]/50 bg-[#55C9A5]/15 text-[#55C9A5]"
              : "border-[#1A2432] bg-[#0D1520] text-[#7D8999]"
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1.5">
            <span className="sd-mono truncate text-[11px] font-semibold text-[#E5E7EB]">
              {device.label}
            </span>
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                selected ? "bg-[#55C9A5] shadow-[0_0_6px_#55C9A5]" : "bg-[#2C4652]"
              }`}
            />
          </div>
          <p className="sd-mono mt-0.5 truncate text-[9px] tracking-[0.06em] text-[#7D8999]">
            {device.sublabel[lang]}
          </p>
        </div>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
});

const PacketEdge = memo(function PacketEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<PacketFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 6,
  });

  const active = Boolean(data?.active);
  const running = Boolean(data?.running);
  const dur = `${data?.durationSec ?? 3}s`;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: active ? "#55C9A5" : "#223246",
          strokeWidth: active ? 1.65 : 1.15,
          opacity: active ? 0.92 : 0.72,
        }}
      />
      {running && (
        <circle
          r={active ? 3.2 : 2.3}
          fill="#55C9A5"
          style={{ filter: "drop-shadow(0 0 4px rgba(85,201,165,0.85))" }}
        >
          <animateMotion dur={dur} repeatCount="indefinite" path={edgePath} />
        </circle>
      )}
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: "none",
            }}
            className={`sd-mono rounded-[1px] border px-1 py-0.25 text-[8px] tracking-[0.04em] ${
              active
                ? "border-[#55C9A5]/50 bg-[#07110F] text-[#55C9A5]"
                : "border-[#1A2432] bg-[#05080D]/90 text-[#687687]"
            }`}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
});

const nodeTypes = { noc: NocNode };
const edgeTypes = { packet: PacketEdge };

interface TopologyInnerProps {
  lang: Lang;
}

function TopologyCanvas({ lang }: TopologyInnerProps) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const [selectedId, setSelectedId] = useState<string>("mikrotik");
  const [packetsRunning, setPacketsRunning] = useState<boolean>(true);
  const t = UI_COPY[lang];

  const neighborIds = useMemo(() => {
    const set = new Set<string>();
    for (const link of TOPOLOGY_LINKS) {
      if (link.source === selectedId) set.add(link.target);
      if (link.target === selectedId) set.add(link.source);
    }
    return set;
  }, [selectedId]);

  const nodes: NocFlowNode[] = useMemo(
    () =>
      TOPOLOGY_DEVICES.map((device) => ({
        id: device.id,
        type: "noc",
        position: device.position,
        draggable: false,
        data: {
          device,
          lang,
          selected: device.id === selectedId,
          connected: neighborIds.has(device.id),
        },
      })),
    [lang, neighborIds, selectedId],
  );

  const edges: PacketFlowEdge[] = useMemo(
    () =>
      TOPOLOGY_LINKS.map((link) => ({
        id: link.id,
        source: link.source,
        target: link.target,
        type: "packet",
        data: {
          label: link.label,
          durationSec: link.durationSec,
          running: packetsRunning,
          active: link.source === selectedId || link.target === selectedId,
        },
      })),
    [packetsRunning, selectedId],
  );

  const selectedDevice = useMemo(
    () => TOPOLOGY_DEVICES.find((d) => d.id === selectedId) ?? TOPOLOGY_DEVICES[0],
    [selectedId],
  );

  const handleNodeClick = useCallback((_: React.MouseEvent, node: NocFlowNode) => {
    setSelectedId(node.id);
  }, []);

  const SelectedIcon = ICON_MAP[selectedDevice.icon];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Topology Canvas Panel */}
      <div className="sd-card sd-crosshairs flex flex-col overflow-hidden lg:col-span-8">
        {/* Top Demo Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A2432] bg-[#0D1520] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D4A756]" />
            <span className="sd-mono text-[9.5px] font-medium tracking-[0.1em] text-[#D4A756]">
              {t.infraBanner}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPacketsRunning((prev) => !prev)}
              className="sd-mono inline-flex items-center gap-1.5 rounded-[2px] border border-[#1A2432] bg-[#0A1018] px-2.5 py-1 text-[10px] text-[#E5E7EB] transition-colors hover:border-[#55C9A5]/50 hover:text-[#55C9A5]"
            >
              {packetsRunning ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span className="hidden sm:inline">{t.infraPause}</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span className="hidden sm:inline">{t.infraPlay}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => zoomIn({ duration: 200 })}
              className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#1A2432] bg-[#0A1018] text-[#7D8999] hover:border-[#55C9A5]/50 hover:text-[#55C9A5]"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => zoomOut({ duration: 200 })}
              className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#1A2432] bg-[#0A1018] text-[#7D8999] hover:border-[#55C9A5]/50 hover:text-[#55C9A5]"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fitView({ padding: 0.08, duration: 250 })}
              className="sd-mono inline-flex items-center gap-1 rounded-[2px] border border-[#1A2432] bg-[#0A1018] px-2 py-1 text-[10px] text-[#7D8999] hover:border-[#55C9A5]/50 hover:text-[#55C9A5]"
              aria-label={t.infraReset}
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">{t.infraReset}</span>
            </button>
          </div>
        </div>

        {/* Interactive Flow Surface */}
        <div className="sd-noc-flow h-[420px] w-full sm:h-[490px] lg:h-[530px]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodeClick={handleNodeClick}
            fitView
            fitViewOptions={{ padding: 0.08 }}
            minZoom={0.35}
            maxZoom={1.55}
            nodesConnectable={false}
            elementsSelectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1}
              color="#1A2636"
            />
          </ReactFlow>
        </div>

        {/* Quick Node Strip (great for mobile & keyboard users) */}
        <div className="flex flex-wrap gap-1.5 border-t border-[#1A2432] bg-[#060A10] px-3.5 py-2.5">
          {TOPOLOGY_DEVICES.map((device) => (
            <button
              key={device.id}
              type="button"
              onClick={() => setSelectedId(device.id)}
              className={`sd-mono rounded-[1px] border px-2 py-1 text-[9.5px] transition-colors ${
                device.id === selectedId
                  ? "border-[#55C9A5] bg-[#55C9A5]/15 text-[#55C9A5]"
                  : "border-[#1A2432] bg-[#0A1018] text-[#7D8999] hover:text-[#E5E7EB]"
              }`}
            >
              {device.label}
            </button>
          ))}
        </div>
      </div>

      {/* Technical Side Inspector Panel */}
      <aside className="sd-card sd-card-accent flex flex-col justify-between p-5 lg:col-span-4">
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-[#1A2432] pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#55C9A5]/50 bg-[#55C9A5]/10 text-[#55C9A5]">
                <SelectedIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="sd-mono text-[9.5px] tracking-[0.14em] text-[#55C9A5]">
                  {t.inspectorZone}: {selectedDevice.zone[lang]}
                </p>
                <h3 className="text-[17px] font-bold text-[#E5E7EB]">
                  {selectedDevice.label}
                </h3>
              </div>
            </div>
            <span className="sd-mono rounded-[1px] border border-[#D4A756]/35 bg-[#D4A756]/10 px-1.5 py-0.5 text-[9px] text-[#D4A756]">
              DEMO
            </span>
          </div>

          <p className="mt-4 text-[13.5px] leading-[1.68] text-[#C5CCD6]">
            {selectedDevice.description[lang]}
          </p>

          <div className="mt-5">
            <h4 className="sd-mono text-[10px] tracking-[0.14em] text-[#7D8999]">
              {t.inspectorProtocols}
            </h4>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedDevice.protocols.map((proto) => (
                <span
                  key={proto}
                  className="sd-mono rounded-[1px] border border-[#55C9A5]/30 bg-[#55C9A5]/10 px-2 py-0.5 text-[10px] text-[#55C9A5]"
                >
                  {proto}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <h4 className="sd-mono text-[10px] tracking-[0.14em] text-[#7D8999]">
              {t.inspectorRole}
            </h4>
            <ul className="mt-2 space-y-1.5">
              {selectedDevice.responsibilities[lang].map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12.5px] text-[#E5E7EB]">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#55C9A5]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 rounded-[2px] border border-[#1A2432] bg-[#0D1520] p-3.5">
            <h4 className="sd-mono text-[9.5px] tracking-[0.14em] text-[#55C9A5]">
              {t.inspectorSecurity}
            </h4>
            <p className="mt-1.5 text-[12px] leading-[1.58] text-[#9AA6B5]">
              {selectedDevice.securityNotes[lang]}
            </p>
          </div>
        </div>

        {/* Connected Devices Jump Links */}
        <div className="mt-5 border-t border-[#1A2432] pt-4">
          <h4 className="sd-mono text-[10px] tracking-[0.14em] text-[#7D8999]">
            {t.inspectorLinks}
          </h4>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Array.from(neighborIds).map((nid) => {
              const target = TOPOLOGY_DEVICES.find((d) => d.id === nid);
              if (!target) return null;
              return (
                <button
                  key={nid}
                  type="button"
                  onClick={() => setSelectedId(nid)}
                  className="sd-mono rounded-[2px] border border-[#1A2432] bg-[#060A10] px-2 py-1 text-[10px] text-[#E5E7EB] transition-colors hover:border-[#55C9A5]/60 hover:text-[#55C9A5]"
                >
                  → {target.label}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function NetworkTopology({ lang }: { lang: Lang }) {
  const t = UI_COPY[lang];
  return (
    <section
      id="infrastructure"
      className="sd-section mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="mb-6 flex flex-col gap-2">
        <span className="sd-kicker">{t.infraKicker}</span>
        <h2 className="text-[clamp(1.5rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] text-[#E5E7EB]">
          {t.infraTitle}
        </h2>
        <p className="max-w-[68ch] text-[14px] text-[#7D8999]">{t.infraHint}</p>
      </div>

      <ReactFlowProvider>
        <TopologyCanvas lang={lang} />
      </ReactFlowProvider>
    </section>
  );
}
