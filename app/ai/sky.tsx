import s from "./search.module.css";

export type Scene = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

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
      {(scene === "rain" || scene === "storm") && <div className={s.rain} />}
      {scene === "storm" && <div className={s.flash} />}
      {scene === "snow" && <div className={s.snow} />}
      {scene === "fog" && <div className={s.fog} />}
      <svg className={s.mountains} viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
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
          d="M0 240V172c90-18 170-26 250-10 85 17 155-32 230-34 80-2 150 34 220 18 75-18 135-62 215-64 80-2 145 48 225 48 80 0 175-30 300-14v124z"
        />
        {/* Gentle Masis & Sis inspired horizon */}
        <path
          fill="url(#mtnNearGrad)"
          d="M0 240v-44l150-18 165 14 145-36 135-26 115-64 38-20 42 20 82 48 64 20 46-24 44-32 58 34 90 48 166 12v116z"
        />
        <path
          fill="url(#mtnCapGrad)"
          d="M710 66l38-20 42 20 38 22c-16-6-28 2-40 6-14 4-24-4-38-2-14 2-24 10-40 6-12-4-18-10-28-14z"
        />
        <path
          fill="url(#mtnCapGrad)"
          d="M1082 100l44-32 42 24c-14-4-24 4-36 8-12 4-22-2-32 4-10 4-14 2-18-4z"
          opacity="0.7"
        />
      </svg>
    </div>
  );
}
