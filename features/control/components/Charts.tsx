"use client";

import styles from "../../../app/admin/admin.module.css";

export interface LatencyPoint {
  t: string;
  latencyMs: number;
  status: string;
  appId?: string;
}

export function LatencyLineChart({
  data,
  emptyLabel = "No probe samples recorded in this range yet.",
}: {
  data: LatencyPoint[];
  emptyLabel?: string;
}) {
  if (!data || data.length === 0) {
    return <div className={styles.chartEmpty}>{emptyLabel}</div>;
  }

  const w = 640;
  const h = 156;
  const padX = 28;
  const padY = 16;
  const maxVal = Math.max(200, ...data.map((d) => d.latencyMs));
  const stepX = data.length > 1 ? (w - padX * 2) / (data.length - 1) : 0;

  const pts = data.map((d, i) => {
    const x = padX + i * stepX;
    const y = h - padY - (d.latencyMs / maxVal) * (h - padY * 2);
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${h - padY} L${pts[0].x.toFixed(1)},${h - padY} Z`;

  return (
    <div className={styles.chartWrap}>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.chartSvg} role="img" aria-label="Response latency chart">
        {[0, 0.5, 1].map((frac) => {
          const y = h - padY - frac * (h - padY * 2);
          return (
            <g key={frac}>
              <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="var(--c-border)" strokeDasharray="3 3" />
              <text x={4} y={y + 3} fontSize="9" fill="var(--c-muted)">
                {Math.round(maxVal * frac)}ms
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill="rgba(37, 99, 235, 0.14)" />
        <path d={linePath} fill="none" stroke="var(--c-accent)" strokeWidth="2" />
        {pts.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="2.6"
            fill={p.status === "online" ? "#10b981" : p.status === "degraded" ? "#f59e0b" : "#ef4444"}
          >
            <title>{`${p.appId ? p.appId + " · " : ""}${p.latencyMs}ms · ${p.status} · ${p.t}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

export function BarSeriesChart({
  buckets,
  emptyLabel = "No events in selected time range.",
}: {
  buckets: Array<{ label: string; value: number }>;
  emptyLabel?: string;
}) {
  const total = buckets.reduce((a, b) => a + b.value, 0);
  if (!buckets.length || total === 0) {
    return <div className={styles.chartEmpty}>{emptyLabel}</div>;
  }
  const max = Math.max(1, ...buckets.map((b) => b.value));
  return (
    <div className={styles.barChart}>
      {buckets.map((b) => (
        <div key={b.label} className={styles.barCol} title={`${b.label}: ${b.value}`}>
          <div className={styles.barTrack}>
            <div className={styles.barFill} style={{ height: `${Math.max(6, Math.round((b.value / max) * 100))}%` }} />
          </div>
          <span className={styles.barLabel}>{b.label}</span>
        </div>
      ))}
    </div>
  );
}
