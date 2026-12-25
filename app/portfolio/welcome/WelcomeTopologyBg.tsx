"use client";

interface TopologyNode {
  id: string;
  x: number;
  y: number;
  kind: "diamond" | "square" | "circle";
}

interface TopologyEdge {
  id: string;
  d: string;
  duration: string;
  begin: string;
  accent?: boolean;
}

// Spacious minimalist network fabric framed around the edges so the center headline stays crisp.
const NODES: TopologyNode[] = [
  { id: "n-tl1", x: 110, y: 155, kind: "square" },
  { id: "n-tl2", x: 255, y: 225, kind: "diamond" },
  { id: "n-tl3", x: 165, y: 390, kind: "circle" },
  { id: "n-bl1", x: 105, y: 610, kind: "square" },
  { id: "n-bl2", x: 295, y: 685, kind: "circle" },
  { id: "n-bl3", x: 430, y: 550, kind: "diamond" },
  { id: "n-tc1", x: 520, y: 130, kind: "circle" },
  { id: "n-tc2", x: 920, y: 125, kind: "circle" },
  { id: "n-bc1", x: 560, y: 785, kind: "square" },
  { id: "n-bc2", x: 880, y: 790, kind: "square" },
  { id: "n-tr1", x: 1330, y: 170, kind: "square" },
  { id: "n-tr2", x: 1185, y: 245, kind: "diamond" },
  { id: "n-tr3", x: 1275, y: 425, kind: "circle" },
  { id: "n-br1", x: 1335, y: 645, kind: "square" },
  { id: "n-br2", x: 1145, y: 700, kind: "circle" },
  { id: "n-br3", x: 1010, y: 555, kind: "diamond" },
];

const EDGES: TopologyEdge[] = [
  { id: "e1", d: "M110 155 L255 225 L520 130", duration: "9.5s", begin: "0s", accent: true },
  { id: "e2", d: "M110 155 L165 390 L105 610", duration: "11s", begin: "-3s" },
  { id: "e3", d: "M255 225 L165 390 L295 685", duration: "10.5s", begin: "-1.5s", accent: true },
  { id: "e4", d: "M105 610 L295 685 L560 785", duration: "8.8s", begin: "-4.2s" },
  { id: "e5", d: "M295 685 L430 550 L560 785", duration: "7.6s", begin: "-2.1s", accent: true },
  { id: "e6", d: "M520 130 L920 125", duration: "9.2s", begin: "-5s" },
  { id: "e7", d: "M920 125 L1185 245 L1330 170", duration: "9.8s", begin: "-1.2s", accent: true },
  { id: "e8", d: "M1330 170 L1275 425 L1335 645", duration: "11.4s", begin: "-6s" },
  { id: "e9", d: "M1185 245 L1275 425 L1145 700", duration: "10.2s", begin: "-3.6s", accent: true },
  { id: "e10", d: "M1335 645 L1145 700 L880 790", duration: "8.6s", begin: "-0.8s" },
  { id: "e11", d: "M1145 700 L1010 555 L880 790", duration: "7.9s", begin: "-4.6s", accent: true },
  { id: "e12", d: "M560 785 L880 790", duration: "8.4s", begin: "-2.7s" },
  // Subtle cross-frame dashed optical backhaul lines
  { id: "e13", d: "M255 225 L430 550", duration: "12s", begin: "-7s" },
  { id: "e14", d: "M1185 245 L1010 555", duration: "12.6s", begin: "-5.5s" },
];

export default function WelcomeTopologyBg() {
  return (
    <div className="sd-w-topo" aria-hidden="true">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="sd-w-topo-svg"
        role="presentation"
      >
        <defs>
          <filter id="sdPacketGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Link paths */}
        <g>
          {EDGES.map((edge) => (
            <path
              key={edge.id}
              d={edge.d}
              fill="none"
              stroke={edge.accent ? "rgba(85, 201, 165, 0.16)" : "rgba(125, 137, 153, 0.14)"}
              strokeWidth="1"
              strokeDasharray={edge.id === "e13" || edge.id === "e14" ? "3 7" : undefined}
            />
          ))}
        </g>

        {/* Moving data packets */}
        <g className="sd-w-packets">
          {EDGES.map((edge, idx) => (
            <circle
              key={`pkt-${edge.id}`}
              r={edge.accent ? "2.4" : "1.8"}
              fill={edge.accent ? "#55C9A5" : "#8FA3B8"}
              opacity={edge.accent ? "0.9" : "0.62"}
              filter={edge.accent ? "url(#sdPacketGlow)" : undefined}
            >
              <animateMotion
                dur={edge.duration}
                begin={edge.begin}
                repeatCount="indefinite"
                path={edge.d}
                keyPoints={idx % 2 === 0 ? "0;1" : "1;0"}
                keyTimes="0;1"
                calcMode="linear"
              />
            </circle>
          ))}
        </g>

        {/* Topology nodes */}
        <g>
          {NODES.map((node) => {
            if (node.kind === "square") {
              return (
                <g key={node.id} transform={`translate(${node.x} ${node.y})`}>
                  <rect
                    x="-4.5"
                    y="-4.5"
                    width="9"
                    height="9"
                    rx="1"
                    fill="#0A1018"
                    stroke="rgba(85, 201, 165, 0.4)"
                    strokeWidth="1"
                  />
                  <rect x="-1.5" y="-1.5" width="3" height="3" fill="rgba(85, 201, 165, 0.72)" />
                </g>
              );
            }
            if (node.kind === "diamond") {
              return (
                <g key={node.id} transform={`translate(${node.x} ${node.y}) rotate(45)`}>
                  <rect
                    x="-4.5"
                    y="-4.5"
                    width="9"
                    height="9"
                    fill="#0A1018"
                    stroke="rgba(125, 137, 153, 0.42)"
                    strokeWidth="1"
                  />
                </g>
              );
            }
            return (
              <g key={node.id} transform={`translate(${node.x} ${node.y})`}>
                <circle
                  r="4"
                  fill="#0A1018"
                  stroke="rgba(125, 137, 153, 0.44)"
                  strokeWidth="1"
                />
                <circle r="1.4" fill="rgba(85, 201, 165, 0.58)" />
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
