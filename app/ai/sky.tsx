import type { CSSProperties } from "react";
import s from "./search.module.css";

export type Scene = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

// Deterministic pseudo-random helper so SSR and client markup match identically.
function pr(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const RAIN_DROPS = Array.from({ length: 96 }, (_, i) => {
  const depth = i < 34 ? 0 : i < 70 ? 1 : 2;
  const left = pr(i + 1) * 100;
  const delay = -pr(i + 101) * 2.4;
  const dur = depth === 0 ? 1.25 + pr(i + 201) * 0.45 : depth === 1 ? 0.88 + pr(i + 201) * 0.3 : 0.62 + pr(i + 201) * 0.22;
  const len = depth === 0 ? 42 + pr(i + 301) * 22 : depth === 1 ? 66 + pr(i + 301) * 30 : 94 + pr(i + 301) * 36;
  const opacity = depth === 0 ? 0.26 + pr(i + 401) * 0.12 : depth === 1 ? 0.4 + pr(i + 401) * 0.16 : 0.58 + pr(i + 401) * 0.2;
  const width = depth === 2 ? 2 : depth === 1 ? 1.5 : 1.2;
  return {
    left: `${left.toFixed(2)}%`,
    height: `${len.toFixed(0)}px`,
    width: `${width}px`,
    opacity: Number(opacity.toFixed(2)),
    animationDuration: `${dur.toFixed(2)}s`,
    animationDelay: `${delay.toFixed(2)}s`,
  } satisfies CSSProperties;
});

const SNOW_FLAKES = Array.from({ length: 64 }, (_, i) => {
  const depth = i < 24 ? 0 : i < 46 ? 1 : 2;
  const size = depth === 0 ? 2.5 + pr(i + 11) * 1.5 : depth === 1 ? 4 + pr(i + 11) * 2 : 6 + pr(i + 11) * 3;
  const left = pr(i + 51) * 100;
  const dur = depth === 0 ? 13 + pr(i + 91) * 5 : depth === 1 ? 9 + pr(i + 91) * 4 : 6.5 + pr(i + 91) * 2.5;
  const delay = -pr(i + 131) * dur;
  const drift = (pr(i + 171) * 2 - 1) * (depth === 0 ? 24 : depth === 1 ? 42 : 60);
  const opacity = depth === 0 ? 0.4 + pr(i + 211) * 0.2 : depth === 1 ? 0.62 + pr(i + 211) * 0.22 : 0.82 + pr(i + 211) * 0.18;
  return {
    left: `${left.toFixed(2)}%`,
    width: `${size.toFixed(1)}px`,
    height: `${size.toFixed(1)}px`,
    opacity: Number(opacity.toFixed(2)),
    animationDuration: `${dur.toFixed(2)}s`,
    animationDelay: `${delay.toFixed(2)}s`,
    ["--drift" as string]: `${drift.toFixed(0)}px`,
  } satisfies CSSProperties;
});

// Decorative atmospheric sky. Pure CSS/SVG layers, hidden from assistive tech.
export default function Sky({ scene, day }: { scene: Scene; day: boolean }) {
  const clouds = scene === "partly" ? 3 : scene === "clear" ? 0 : 4;
  return (
    <div className={s.sky} aria-hidden="true">
      {!day && (scene === "clear" || scene === "partly") && <div className={s.stars} />}
      {(scene === "clear" || scene === "partly") && (day ? <div className={s.sun} /> : <div className={s.moon} />)}
      {Array.from({ length: clouds }, (_, i) => (
        <div key={i} className={s.cloud} style={{ ["--i" as string]: i }} />
      ))}
      {(scene === "rain" || scene === "storm") && (
        <>
          <div className={s.rainLayer}>
            {RAIN_DROPS.map((style, i) => (
              <span key={i} className={s.drop} style={style} />
            ))}
          </div>
          <div className={s.rainMist} />
        </>
      )}
      {scene === "storm" && <div className={s.flash} />}
      {scene === "snow" && (
        <div className={s.snowLayer}>
          {SNOW_FLAKES.map((style, i) => (
            <span key={i} className={s.flake} style={style} />
          ))}
        </div>
      )}
      {scene === "fog" && <div className={s.fog} />}
      <svg className={s.mountains} viewBox="0 0 1440 240" preserveAspectRatio="none">
        <defs>
          <linearGradient id="mtnFarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mtn-far)" />
            <stop offset="100%" stopColor="var(--mtn-near)" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="mtnNearGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mtn-near)" />
            <stop offset="100%" stopColor="var(--mtn-base)" />
          </linearGradient>
          <linearGradient id="mtnCapGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mtn-cap)" />
            <stop offset="100%" stopColor="var(--mtn-cap)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          fill="url(#mtnFarGrad)"
          d="M0 240V176C95 152 175 138 260 156C345 174 420 128 505 122C590 116 645 152 725 136C805 120 865 88 945 96C1025 104 1095 144 1185 136C1275 128 1355 112 1440 128V240Z"
        />
        {/* Full-width Masis & Sis inspired horizon */}
        <path
          fill="url(#mtnNearGrad)"
          d="M0 240V198C120 184 220 176 320 190C415 204 495 158 585 134C645 118 690 78 748 48C804 78 852 114 918 138C962 154 996 122 1034 86C1074 118 1128 158 1218 174C1308 190 1378 182 1440 176V240Z"
        />
        <path
          fill="url(#mtnCapGrad)"
          d="M710 71L748 48L788 70L816 88C800 84 786 91 774 95C760 99 750 90 738 92C724 94 714 102 699 97C691 93 696 81 710 71Z"
        />
        <path
          fill="url(#mtnCapGrad)"
          d="M1006 112L1034 86L1064 111C1052 108 1042 114 1032 118C1022 121 1014 114 1006 112Z"
          opacity="0.7"
        />
      </svg>
    </div>
  );
}
