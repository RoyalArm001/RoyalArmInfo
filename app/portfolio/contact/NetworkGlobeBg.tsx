"use client";

export default function NetworkGlobeBg() {
  return (
    <div className="sd-ct-globe-wrap" aria-hidden="true">
      <svg viewBox="0 0 560 560" className="sd-ct-globe-svg" role="presentation">
        <defs>
          <radialGradient id="sdGlobeFade" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(85, 201, 165, 0.09)" />
            <stop offset="68%" stopColor="rgba(85, 201, 165, 0.025)" />
            <stop offset="100%" stopColor="rgba(5, 8, 13, 0)" />
          </radialGradient>
        </defs>

        <circle cx="280" cy="280" r="245" fill="url(#sdGlobeFade)" />

        {/* Outer tilted orbital ring */}
        <g className="sd-ct-orbit-ring">
          <ellipse
            cx="280"
            cy="280"
            rx="248"
            ry="82"
            transform="rotate(-22 280 280)"
            fill="none"
            stroke="rgba(85, 201, 165, 0.16)"
            strokeWidth="1"
            strokeDasharray="4 8"
          />
        </g>

        {/* Core wireframe globe */}
        <g className="sd-ct-sphere">
          <circle
            cx="280"
            cy="280"
            r="204"
            fill="none"
            stroke="rgba(125, 137, 153, 0.18)"
            strokeWidth="1"
          />

          {/* Latitude ellipses */}
          <ellipse cx="280" cy="280" rx="204" ry="54" fill="none" stroke="rgba(125, 137, 153, 0.13)" strokeWidth="1" />
          <ellipse cx="280" cy="206" rx="188" ry="38" fill="none" stroke="rgba(125, 137, 153, 0.11)" strokeWidth="1" />
          <ellipse cx="280" cy="354" rx="188" ry="38" fill="none" stroke="rgba(125, 137, 153, 0.11)" strokeWidth="1" />
          <ellipse cx="280" cy="142" rx="134" ry="22" fill="none" stroke="rgba(125, 137, 153, 0.09)" strokeWidth="1" />
          <ellipse cx="280" cy="418" rx="134" ry="22" fill="none" stroke="rgba(125, 137, 153, 0.09)" strokeWidth="1" />

          {/* Meridian arcs */}
          <ellipse cx="280" cy="280" rx="46" ry="204" fill="none" stroke="rgba(85, 201, 165, 0.14)" strokeWidth="1" />
          <ellipse cx="280" cy="280" rx="108" ry="204" fill="none" stroke="rgba(125, 137, 153, 0.12)" strokeWidth="1" />
          <ellipse cx="280" cy="280" rx="162" ry="204" fill="none" stroke="rgba(125, 137, 153, 0.1)" strokeWidth="1" />
          <line x1="280" y1="76" x2="280" y2="484" stroke="rgba(85, 201, 165, 0.12)" strokeWidth="1" />
          <line x1="76" y1="280" x2="484" y2="280" stroke="rgba(125, 137, 153, 0.12)" strokeWidth="1" />

          {/* Subtle glowing network nodes */}
          {[
            [280, 76],
            [180, 182],
            [352, 212],
            [244, 294],
            [408, 344],
            [162, 354],
            [316, 404],
          ].map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={i % 2 === 0 ? "3" : "2.2"}
              fill="#55C9A5"
              opacity={i % 2 === 0 ? "0.62" : "0.42"}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
