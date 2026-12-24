"use client";

import type { ProjectItem } from "../types";

interface BlueprintProps {
  kind: ProjectItem["blueprint"];
  code: string;
}

export default function ProjectBlueprint({ kind, code }: BlueprintProps) {
  return (
    <div className="relative h-[142px] w-full overflow-hidden border-b border-[#1A2432] bg-[#060A10]">
      <svg
        viewBox="0 0 360 142"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${code}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#14202E" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="360" height="142" fill={`url(#grid-${code})`} />

        {kind === "topology" && (
          <g stroke="#294057" strokeWidth="1.2" fill="none">
            <path d="M 60 71 L 140 71 M 140 71 L 210 38 M 140 71 L 210 104 M 210 38 L 295 38 M 210 104 L 295 104" stroke="#55C9A5" strokeOpacity="0.55" />
            <rect x="34" y="57" width="48" height="28" rx="2" fill="#0A1018" stroke="#55C9A5" />
            <rect x="122" y="55" width="44" height="32" rx="2" fill="#0A1018" stroke="#55C9A5" />
            <rect x="196" y="25" width="46" height="26" rx="2" fill="#0A1018" />
            <rect x="196" y="91" width="46" height="26" rx="2" fill="#0A1018" />
            <rect x="278" y="25" width="48" height="26" rx="2" fill="#0A1018" />
            <rect x="278" y="91" width="48" height="26" rx="2" fill="#0A1018" />
            <text x="58" y="74" textAnchor="middle" fill="#E5E7EB" fontSize="8" fontFamily="monospace">WAN</text>
            <text x="144" y="74" textAnchor="middle" fill="#55C9A5" fontSize="8" fontFamily="monospace">CORE</text>
            <text x="219" y="41" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">VLAN10</text>
            <text x="219" y="107" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">VLAN20</text>
            <text x="302" y="41" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">AP/WiFi</text>
            <text x="302" y="107" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">LAN</text>
          </g>
        )}

        {kind === "rack" && (
          <g fill="none">
            <rect x="96" y="18" width="168" height="106" rx="2" fill="#0A1018" stroke="#294057" strokeWidth="1.2" />
            {[0, 1, 2, 3].map((row) => {
              const y = 29 + row * 23;
              return (
                <g key={row}>
                  <rect x="108" y={y} width="144" height="16" rx="1" fill="#0D1520" stroke={row === 1 ? "#55C9A5" : "#1F3042"} />
                  <circle cx="118" cy={y + 8} r="2.2" fill={row === 1 ? "#55C9A5" : "#324963"} />
                  <line x1="128" y1={y + 8} x2="210" y2={y + 8} stroke="#1F3042" strokeWidth="2" strokeDasharray="4 4" />
                  <text x="242" y={y + 11} textAnchor="end" fill="#7D8999" fontSize="7" fontFamily="monospace">
                    {row === 0 ? "DC" : row === 1 ? "AD/DNS" : row === 2 ? "GPO" : "DHCP"}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {kind === "cluster" && (
          <g fill="none">
            {[0, 1, 2].map((col) => {
              const x = 44 + col * 96;
              return (
                <g key={col}>
                  <rect x={x} y="24" width="76" height="62" rx="2" fill="#0A1018" stroke={col === 1 ? "#55C9A5" : "#294057"} />
                  <rect x={x + 8} y="36" width="60" height="16" rx="1" fill="#0D1520" stroke="#1F3042" />
                  <rect x={x + 8} y="58" width="60" height="16" rx="1" fill="#0D1520" stroke="#1F3042" />
                  <text x={x + 38} y="47" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">VM-0{col + 1}</text>
                  <text x={x + 38} y="69" textAnchor="middle" fill="#55C9A5" fontSize="7" fontFamily="monospace">LXC-0{col + 1}</text>
                  <line x1={x + 38} y1="86" x2={x + 38} y2="104" stroke="#55C9A5" strokeOpacity="0.5" />
                </g>
              );
            })}
            <rect x="44" y="104" width="268" height="20" rx="2" fill="#0A1018" stroke="#55C9A5" strokeOpacity="0.7" />
            <text x="178" y="117" textAnchor="middle" fill="#E5E7EB" fontSize="8" fontFamily="monospace">ZFS STORAGE POOL // SNAPSHOTS</text>
          </g>
        )}

        {kind === "tunnel" && (
          <g fill="none">
            <rect x="34" y="48" width="72" height="46" rx="2" fill="#0A1018" stroke="#294057" />
            <rect x="254" y="48" width="72" height="46" rx="2" fill="#0A1018" stroke="#294057" />
            <rect x="130" y="54" width="100" height="34" rx="2" fill="#0D1520" stroke="#55C9A5" strokeDasharray="4 3" />
            <line x1="106" y1="71" x2="254" y2="71" stroke="#55C9A5" strokeWidth="1.6" />
            <text x="70" y="74" textAnchor="middle" fill="#E5E7EB" fontSize="8" fontFamily="monospace">ADMIN</text>
            <text x="180" y="74" textAnchor="middle" fill="#55C9A5" fontSize="8" fontFamily="monospace">ENCRYPTED VPN</text>
            <text x="290" y="74" textAnchor="middle" fill="#E5E7EB" fontSize="8" fontFamily="monospace">LAN</text>
          </g>
        )}

        {kind === "dashboard" && (
          <g fill="none">
            <rect x="46" y="20" width="268" height="102" rx="2" fill="#0A1018" stroke="#294057" />
            <line x1="46" y1="36" x2="314" y2="36" stroke="#1A2432" />
            <circle cx="58" cy="28" r="2.2" fill="#55C9A5" />
            <circle cx="68" cy="28" r="2.2" fill="#2A3B4F" />
            <rect x="58" y="46" width="80" height="32" rx="1" fill="#0D1520" stroke="#1F3042" />
            <rect x="148" y="46" width="154" height="32" rx="1" fill="#0D1520" stroke="#55C9A5" strokeOpacity="0.5" />
            <rect x="58" y="86" width="244" height="24" rx="1" fill="#0D1520" stroke="#1F3042" />
            <polyline points="158,68 182,58 206,64 234,54 262,60 290,50" stroke="#55C9A5" strokeWidth="1.4" />
            <text x="98" y="65" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">REST API</text>
            <text x="180" y="101" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">MYSQL SCHEMA // ENDPOINTS</text>
          </g>
        )}

        {kind === "pipeline" && (
          <g fill="none">
            {["FETCH", "DIFF", "BACKUP", "GIT"].map((lbl, i) => {
              const x = 32 + i * 78;
              return (
                <g key={lbl}>
                  <rect x={x} y="53" width="60" height="36" rx="2" fill="#0A1018" stroke={i === 2 ? "#55C9A5" : "#294057"} />
                  <text x={x + 30} y="74" textAnchor="middle" fill={i === 2 ? "#55C9A5" : "#E5E7EB"} fontSize="8" fontFamily="monospace">{lbl}</text>
                  {i < 3 && <line x1={x + 60} y1="71" x2={x + 78} y2="71" stroke="#55C9A5" strokeOpacity="0.7" />}
                </g>
              );
            })}
          </g>
        )}

        {kind === "edge" && (
          <g fill="none">
            <ellipse cx="180" cy="48" rx="84" ry="22" fill="#0A1018" stroke="#55C9A5" strokeOpacity="0.7" />
            <text x="180" y="51" textAnchor="middle" fill="#55C9A5" fontSize="8" fontFamily="monospace">EDGE DNS / TLS / WAF</text>
            <line x1="140" y1="70" x2="108" y2="96" stroke="#294057" />
            <line x1="220" y1="70" x2="252" y2="96" stroke="#294057" />
            <rect x="64" y="96" width="88" height="26" rx="2" fill="#0A1018" stroke="#294057" />
            <rect x="208" y="96" width="88" height="26" rx="2" fill="#0A1018" stroke="#294057" />
            <text x="108" y="112" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">ORIGIN A</text>
            <text x="252" y="112" textAnchor="middle" fill="#7D8999" fontSize="7" fontFamily="monospace">ORIGIN B</text>
          </g>
        )}

        {kind === "shield" && (
          <g fill="none">
            <path d="M180 20 L226 38 L220 84 L180 116 L140 84 L134 38 Z" fill="#0A1018" stroke="#55C9A5" strokeWidth="1.4" />
            <path d="M180 34 L212 46 L208 78 L180 100 L152 78 L148 46 Z" fill="#0D1520" stroke="#294057" />
            <text x="180" y="70" textAnchor="middle" fill="#55C9A5" fontSize="8" fontFamily="monospace">DENY</text>
            <line x1="56" y1="68" x2="128" y2="68" stroke="#7D8999" strokeDasharray="3 3" />
            <line x1="232" y1="68" x2="304" y2="68" stroke="#55C9A5" strokeOpacity="0.65" />
          </g>
        )}
      </svg>

      <span className="sd-mono absolute left-3 top-2.5 rounded-[1px] border border-[#1A2432] bg-[#05080D]/90 px-1.5 py-0.5 text-[9px] tracking-[0.14em] text-[#55C9A5]">
        {code}
      </span>
      <span className="sd-mono absolute right-3 top-2.5 rounded-[1px] border border-[#D4A756]/35 bg-[#05080D]/90 px-1.5 py-0.5 text-[9px] tracking-[0.1em] text-[#D4A756]">
        TEMPLATE
      </span>
    </div>
  );
}
