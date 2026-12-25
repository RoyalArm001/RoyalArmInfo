"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { motion, MotionConfig } from "framer-motion";
import { jetbrainsMono } from "../fonts";
import WelcomeExperience from "../welcome/WelcomeSection";
import {
  ARMENIAN_CHARS,
  ARMENIAN_HIGHLIGHT,
  ARMENIAN_TEXT,
  ERROR_404_DURATION_MS,
  type IntroPhase,
  useIntroController,
} from "./controller";
import "./intro.css";

const ServerScene3D = dynamic(() => import("./scene/ServerScene3D"), {
  ssr: false,
  loading: () => null,
});

interface Error404IntroProps {
  durationMs?: number;
  structuredData?: Record<string, unknown>;
  onSceneReveal?: () => void;
  onOnline?: () => void;
  onMainReady?: () => void;
}

const HUD_STATUS = {
  error_404: "SIGNAL_LOST // FAULT",
  server_scene: "HARDWARE_FAULT // RACK_OFFLINE",
  shutdown: "POWER_DOWN // SHUTTING DOWN",
  power_off: "RACK_DARK // POWER OFF",
  booting: "POST // BOOT SEQUENCE",
  online: "SYSTEM_ONLINE // CONNECTED",
  scene_fade: "TRANSITION // DARKENING",
  armenian_type: "PROMPT // INITIALIZING",
  armenian_hold: "PROMPT // READY",
  text_fade: "TRANSITION // ENTERING",
  main_ready: "MAIN // READY",
} satisfies Record<IntroPhase, string>;

const HL_CODE_UNIT_START = ARMENIAN_TEXT.indexOf(ARMENIAN_HIGHLIGHT);
const HL_START = Array.from(ARMENIAN_TEXT.slice(0, HL_CODE_UNIT_START)).length;
const HL_END = HL_START + Array.from(ARMENIAN_HIGHLIGHT).length;

export default function Error404Intro({
  durationMs = ERROR_404_DURATION_MS,
  structuredData,
  onSceneReveal,
  onOnline,
  onMainReady,
}: Error404IntroProps) {
  const intro = useIntroController({
    durationMs,
    onSceneReveal,
    onOnline,
    onMainReady,
  });

  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
    document.documentElement.dataset.skipEntryLoader = "1";
  }, []);

  if (intro.phase === "main_ready") {
    return (
      <MotionConfig reducedMotion="user">
        <div
          className={`sd-main-container sd-w-shell ${jetbrainsMono.variable}`}
          data-intro-phase="main_ready"
          data-returning={String(intro.isReturningVisitor)}
        >
          {structuredData && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
              }}
            />
          )}
          <WelcomeExperience />
        </div>
      </MotionConfig>
    );
  }

  const elapsedSec = (intro.elapsedMs / 1000).toFixed(1).padStart(4, "0");
  const totalSec = (intro.durationMs / 1000).toFixed(1);
  const isOnline = intro.phase === "online";
  const isBooting = intro.phase === "booting";
  const isSceneFading = intro.phase === "scene_fade";
  const isTextPhase =
    intro.phase === "armenian_type" ||
    intro.phase === "armenian_hold" ||
    intro.phase === "text_fade";
  const isDarkTransition = isSceneFading || isTextPhase;
  const hide404 =
    intro.phase === "shutdown" ||
    intro.phase === "power_off" ||
    intro.phase === "booting" ||
    intro.phase === "online" ||
    isDarkTransition;

  const typed = intro.typedCharCount;
  const preText = ARMENIAN_CHARS.slice(0, Math.min(typed, HL_START)).join("");
  const highlightText =
    typed > HL_START ? ARMENIAN_CHARS.slice(HL_START, Math.min(typed, HL_END)).join("") : "";
  const postText = typed > HL_END ? ARMENIAN_CHARS.slice(HL_END, typed).join("") : "";

  const phaseLabel =
    intro.phase === "error_404"
      ? "PHASE_01"
      : intro.phase === "server_scene"
        ? "PHASE_02"
        : intro.phase === "shutdown" ||
            intro.phase === "power_off" ||
            intro.phase === "booting" ||
            intro.phase === "online"
          ? "PHASE_03"
          : "PHASE_04";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`sd-intro-root ${intro.isSceneVisible ? "is-scene" : ""} ${
          hide404 ? "is-restarting" : ""
        } ${isOnline ? "is-online" : ""} ${isDarkTransition ? "is-dark-fade" : ""} ${
          jetbrainsMono.variable
        }`}
        data-intro-phase={intro.phase}
        data-scene-visible={String(intro.isSceneVisible)}
        data-scene-mounted={String(intro.isSceneMounted)}
        data-restart-locked={String(intro.restartLocked)}
        data-returning={String(intro.isReturningVisitor)}
        data-boot-count={String(intro.visibleBootCount)}
        role="region"
        aria-label="Interactive Error 404 and 3D Server Restart Intro"
      >
        {structuredData && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
            }}
          />
        )}

        {/* Atmospheric CRT layers shifting from crimson fault -> emerald online -> pure dark */}
        <div className="sd-intro-atmosphere" aria-hidden="true" />
        <div className="sd-intro-grid" aria-hidden="true" />
        <div className="sd-intro-scanlines" aria-hidden="true" />
        <div className="sd-intro-sweep" aria-hidden="true" />

        {/* Discreet Skip Intro control */}
        <button
          type="button"
          className={`sd-skip-btn ${intro.isReturningVisitor ? "is-returning" : ""}`}
          onClick={intro.skipIntro}
          data-skip-intro="true"
          aria-label="Skip intro animation"
        >
          Skip Intro
        </button>

        {/* Minimal top HUD */}
        <div className="sd-intro-bar sd-intro-bar-top" aria-hidden="true">
          <span>
            <span
              className={`sd-intro-led ${
                isOnline
                  ? "sd-intro-led-online"
                  : isBooting || intro.phase === "shutdown"
                    ? "sd-intro-led-ready"
                    : intro.phase === "power_off" || isDarkTransition
                      ? "sd-intro-led-off"
                      : ""
              }`}
            />
            {HUD_STATUS[intro.phase]}
          </span>
          <span className="sd-intro-phase-label">{phaseLabel}</span>
        </div>

        <main id="main-content" className="sd-intro-split">
          {!isTextPhase && (
            <div
              className={`sd-intro-left ${hide404 ? "is-glitch-out" : ""}`}
              aria-hidden={hide404}
            >
              <motion.p
                initial={{ opacity: 0.92, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="sd-intro-eyebrow"
              >
                ERROR
              </motion.p>

              <h1 className="sr-only">
                Sipan Danielyan — IT Infrastructure &amp; Network Specialist | Web Developer
              </h1>

              <motion.p
                initial={{ opacity: 0.94, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="sd-intro-code"
                data-text="404"
                aria-hidden="true"
              >
                404
              </motion.p>

              <motion.p
                initial={{ opacity: 0.92, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="sd-intro-subtitle"
              >
                <span>SERVER NOT RESPONDING</span>
                <span className="sd-intro-cursor" aria-hidden="true" />
              </motion.p>

              <motion.div
                initial={{ opacity: 0.92, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="sd-intro-logs"
                aria-label="Simulated diagnostic messages"
              >
                {intro.visibleLogs.map((entry) => (
                  <div key={entry.id} className="sd-intro-log-line">
                    <span className="sd-intro-log-time">
                      {(entry.atMs / 1000).toFixed(1).padStart(4, "0")}s
                    </span>
                    <span
                      className={`sd-intro-log-tag ${
                        entry.severity === "error"
                          ? "sd-intro-log-error"
                          : entry.severity === "warn"
                            ? "sd-intro-log-warn"
                            : "sd-intro-log-info"
                      }`}
                    >
                      [{entry.tag}]
                    </span>
                    <span className="sd-intro-log-text">{entry.text}</span>
                  </div>
                ))}
              </motion.div>
            </div>
          )}

          {intro.isSceneMounted && (
            <div
              className={`sd-intro-right ${intro.isSceneVisible ? "is-visible" : ""} ${
                isSceneFading ? "is-fading" : ""
              }`}
              aria-hidden={!intro.isSceneVisible}
            >
              <ServerScene3D
                phase={intro.phase}
                visibleBootCount={intro.visibleBootCount}
                restartElapsedMs={intro.restartElapsedMs}
                restartLocked={intro.restartLocked}
                onRestartClick={intro.startRestart}
              />
            </div>
          )}

          {isTextPhase && (
            <div
              className={`sd-type-stage ${intro.phase === "text_fade" ? "is-fading" : ""}`}
              aria-label={ARMENIAN_TEXT}
            >
              <p className="sd-type-text" lang="hy" aria-hidden="true">
                <span>{preText}</span>
                {highlightText && (
                  <span className="sd-type-highlight">{highlightText}</span>
                )}
                <span>{postText}</span>
                <span className="sd-type-cursor" />
              </p>
              <span className="sr-only" lang="hy">
                {ARMENIAN_TEXT}
              </span>
            </div>
          )}
        </main>

        <div className="sd-intro-bar sd-intro-bar-bottom" aria-hidden="true">
          <div className="sd-intro-progress-track">
            <div
              className={`sd-intro-progress-fill ${isOnline ? "is-online" : ""}`}
              style={{
                width: intro.isRestartingOrOnline
                  ? isOnline || isDarkTransition
                    ? "100%"
                    : `${Math.min(100, (intro.restartElapsedMs / 6_000) * 100).toFixed(1)}%`
                  : `${(intro.progress * 100).toFixed(1)}%`,
              }}
            />
          </div>
          <div className="sd-intro-bar-row">
            <span>STATE: {intro.phase.toUpperCase()}</span>
            <span>
              {isOnline
                ? "SYSTEM ONLINE // CONNECTION ESTABLISHED"
                : intro.isSceneVisible
                  ? "3D HARDWARE // INTERACTIVE CONSOLE"
                  : "SIMULATED DIAGNOSTIC"}
            </span>
            <span>
              {intro.isRestartingOrOnline
                ? `${(intro.restartElapsedMs / 1000).toFixed(1).padStart(4, "0")}s`
                : `${elapsedSec}s / ${totalSec}s`}
            </span>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
