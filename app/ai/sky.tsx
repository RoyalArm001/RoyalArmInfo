import s from "./search.module.css";

export type Scene = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

// Decorative animated sky. Pure CSS layers, hidden from assistive tech.
export default function Sky({ scene, day }: { scene: Scene; day: boolean }) {
  const clouds = scene === "partly" ? 3 : scene === "clear" ? 0 : 6;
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
      <svg className={s.mountains} viewBox="0 0 1440 260" preserveAspectRatio="none">
        <path
          className={s.far}
          d="M0 260V196l120-30 110 18 130-46 120 28 90-20 140-74 70 26 60-8 120-70 50 22 70 54 110 18 90 40 160-6v112z"
        />
        {/* Masis & Sis silhouette */}
        <path
          className={s.near}
          d="M0 260v-38l180-16 160 10 150-44 120-24 130-92 40-6 60 30 70 52 50 20 60-22 50-30 60 34 90 52 120 26 150 8v140z"
        />
        <path className={s.cap} d="M780 46l40-6 60 30 34 26-44-8-30 10-36-14-40 16-30-6z" />
      </svg>
    </div>
  );
}
