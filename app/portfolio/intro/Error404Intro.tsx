"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, MotionConfig } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { jetbrainsMono } from "../fonts";
import WelcomeExperience from "../welcome/WelcomeSection";
import { IntroAudioEngine } from "./audio";
import {
  ERROR_404_DURATION_MS,
  LOCALIZED_TYPEWRITER,
  type IntroState,
  type SelectedLanguage,
  useIntroController,
} from "./controller";
import MonitorLanguageUI from "./scene/MonitorLanguageUI";
import {
  CHARACTER_TARGET_HEIGHT,
  type CharacterAssetMode,
  type CharacterPoseMode,
} from "./scene/CharacterRig3D";
import { getPhaseGroupLabel } from "./stateMachine";
import "./intro.css";

const VALID_POSES: CharacterPoseMode[] = [
  "idle",
  "walk",
  "stop",
  "turn",
  "look_monitor",
  "reach_right",
  "use_mouse",
];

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
  ERROR_404: "SIGNAL_LOST // FAULT",
  ROOM_REVEAL: "ROOM_REVEAL // LOADING CONSOLE",
  WAITING_FOR_RESTART: "HARDWARE_FAULT // AWAITING RESTART",
  CHARACTER_ENTER: "CHARACTER_ENTER // INACTIVITY TRIGGERED",
  CHARACTER_WALK: "CHARACTER_WALK // IN PROGRESS",
  CHARACTER_INTERACT: "CHARACTER_INTERACT // CONSOLE",
  LANGUAGE_SELECTION: "LANGUAGE_SELECTION // READY",
  SHUTDOWN: "POWER_DOWN // SHUTTING DOWN",
  POWER_OFF: "RACK_DARK // POWER OFF",
  BOOT: "POST // BOOT SEQUENCE",
  ONLINE: "SYSTEM_ONLINE // CONNECTED",
  PORTFOLIO: "PORTFOLIO // READY",
} satisfies Record<IntroState, string>;

const HUD_STATUS_MOBILE = {
  ERROR_404: "FAULT // 404",
  ROOM_REVEAL: "ROOM // LOAD",
  WAITING_FOR_RESTART: "RACK // FAULT",
  CHARACTER_ENTER: "TECH // ENTER",
  CHARACTER_WALK: "TECH // WALK",
  CHARACTER_INTERACT: "TECH // CLICK",
  LANGUAGE_SELECTION: "LANG // READY",
  SHUTDOWN: "POWER // DOWN",
  POWER_OFF: "POWER // OFF",
  BOOT: "BOOT // POST",
  ONLINE: "SYS // ONLINE",
  PORTFOLIO: "READY",
} satisfies Record<IntroState, string>;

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
  const [characterPreview, setCharacterPreview] = useState(false);
  const [characterPose, setCharacterPose] = useState<CharacterPoseMode>("idle");
  const [characterAssetMode, setCharacterAssetMode] = useState<CharacterAssetMode>("temp-rig");
  const [soundMuted, setSoundMuted] = useState(true);
  const [isCompactTouch, setIsCompactTouch] = useState(false);
  const audioRef = useRef<IntroAudioEngine | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 720px)");
    const sync = () => setIsCompactTouch(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const engine = new IntroAudioEngine();
    audioRef.current = engine;
    const onFirstGesture = () => engine.unlock();
    window.addEventListener("pointerdown", onFirstGesture, { once: true });
    window.addEventListener("keydown", onFirstGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    const nextMuted = !soundMuted;
    setSoundMuted(nextMuted);
    audioRef.current?.setMuted(nextMuted);
  };

  const handleLanguageSelect = (locale: SelectedLanguage) => {
    audioRef.current?.playConfirmChime();
    intro.selectLanguageAndRestart(locale);
  };

  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
    document.documentElement.dataset.skipEntryLoader = "1";
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("characterPreview") === "1") {
      setCharacterPreview(true);
    }
    const reqPose = sp.get("pose") as CharacterPoseMode | null;
    if (reqPose && VALID_POSES.includes(reqPose)) {
      setCharacterPose(reqPose);
    }
  }, []);

  const isCharacterSequenceState =
    intro.state === "CHARACTER_ENTER" ||
    intro.state === "CHARACTER_WALK" ||
    intro.state === "CHARACTER_INTERACT";
  // Phase 04 & 06: keep character naturally present during language selection and restart reaction
  // whenever the character sequence was not manually skipped.
  const keepCharacterDuringRestart =
    !intro.characterSkipped &&
    (intro.state === "LANGUAGE_SELECTION" ||
      intro.state === "SHUTDOWN" ||
      intro.state === "POWER_OFF" ||
      intro.state === "BOOT" ||
      intro.state === "ONLINE");
  const showCharacter =
    isCharacterSequenceState || keepCharacterDuringRestart || (characterPreview && intro.isSceneVisible);
  const characterWalkActive =
    (isCharacterSequenceState || keepCharacterDuringRestart) && !characterPreview;

  const activeLang: SelectedLanguage = intro.selectedLanguage ?? "hy";

  if (intro.state === "PORTFOLIO") {
    return (
      <MotionConfig reducedMotion="user">
        <div
          className={`sd-main-container sd-w-shell ${jetbrainsMono.variable}`}
          data-intro-state="PORTFOLIO"
          data-intro-phase="main_ready"
          data-selected-lang={activeLang}
          data-transition-seq={String(intro.transitionSeq)}
          data-character-skipped={String(intro.characterSkipped)}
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
          <WelcomeExperience initialLang={activeLang} />
        </div>
      </MotionConfig>
    );
  }

  const elapsedSec = (intro.elapsedMs / 1000).toFixed(1).padStart(4, "0");
  const totalSec = (intro.durationMs / 1000).toFixed(1);
  const idleSec = (intro.inactivityRemainingMs / 1000).toFixed(1).padStart(3, "0");
  const idleTotalSec = (intro.inactivityDurationMs / 1000).toFixed(1);
  const isOnline = intro.state === "ONLINE";
  const isBooting = intro.state === "BOOT";
  const isSceneFading = intro.textSubPhase === "scene_fade";
  const isTextPhase =
    intro.textSubPhase === "armenian_type" ||
    intro.textSubPhase === "armenian_hold" ||
    intro.textSubPhase === "text_fade";
  const isDarkTransition = isSceneFading || isTextPhase;
  const isLanguageSelect = intro.state === "LANGUAGE_SELECTION" && !isTextPhase;
  const hide404 =
    intro.state === "SHUTDOWN" ||
    intro.state === "POWER_OFF" ||
    intro.state === "BOOT" ||
    intro.state === "ONLINE" ||
    isDarkTransition;

  const hudStatus = isDarkTransition
    ? intro.textSubPhase === "scene_fade"
      ? "TRANSITION // DARKENING"
      : intro.textSubPhase === "armenian_type"
        ? "PROMPT // INITIALIZING"
        : intro.textSubPhase === "armenian_hold"
          ? "PROMPT // READY"
          : "TRANSITION // ENTERING"
    : HUD_STATUS[intro.state];

  const hudStatusMobile = isDarkTransition
    ? intro.textSubPhase === "scene_fade"
      ? "FADE // OUT"
      : "PROMPT // OK"
    : HUD_STATUS_MOBILE[intro.state];

  const phaseLabel = isDarkTransition ? "PHASE_04" : getPhaseGroupLabel(intro.state);

  const phrase = LOCALIZED_TYPEWRITER[activeLang];
  const phraseChars = Array.from(phrase.text);
  const hlStartUnit = phrase.text.indexOf(phrase.highlight);
  const hlStart = hlStartUnit >= 0 ? Array.from(phrase.text.slice(0, hlStartUnit)).length : phraseChars.length;
  const hlEnd = hlStart + Array.from(phrase.highlight).length;
  const typed = intro.typedCharCount;
  const preText = phraseChars.slice(0, Math.min(typed, hlStart)).join("");
  const highlightText =
    typed > hlStart ? phraseChars.slice(hlStart, Math.min(typed, hlEnd)).join("") : "";
  const postText = typed > hlEnd ? phraseChars.slice(hlEnd, typed).join("") : "";

  const centerBottomStatus = isOnline
    ? "SYSTEM ONLINE // CONNECTION ESTABLISHED"
    : intro.state === "WAITING_FOR_RESTART"
      ? intro.inactivityPaused
        ? `IDLE TIMER PAUSED // ${idleSec}s LEFT`
        : `IDLE TIMER: ${idleSec}s / ${idleTotalSec}s`
      : intro.state === "CHARACTER_ENTER" || intro.state === "CHARACTER_WALK"
        ? characterAssetMode === "gltf-rig"
          ? "CHARACTER_WALK // APPROACHING WORKSTATION"
          : "TEMP RIG // WALKING (CLICK RESTART ANYTIME)"
        : intro.state === "CHARACTER_INTERACT"
          ? characterAssetMode === "gltf-rig"
            ? "CHARACTER_INTERACT // CLICKING RESTART"
            : "TEMP RIG // INTERACTING WITH MOUSE"
        : intro.state === "LANGUAGE_SELECTION"
          ? intro.characterSkipped
            ? "LANGUAGE_SELECTION // CHARACTER SKIPPED"
            : "LANGUAGE_SELECTION // AWAITING SELECTION"
          : intro.isSceneVisible
            ? "3D HARDWARE // INTERACTIVE CONSOLE"
            : "SIMULATED DIAGNOSTIC";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`sd-intro-root ${intro.isSceneVisible ? "is-scene" : ""} ${
          isLanguageSelect ? "is-lang-select" : ""
        } ${hide404 ? "is-restarting" : ""} ${isOnline ? "is-online" : ""} ${
          isDarkTransition ? "is-dark-fade" : ""
        } ${jetbrainsMono.variable}`}
        data-intro-state={intro.state}
        data-intro-phase={intro.phase}
        data-transition-seq={String(intro.transitionSeq)}
        data-scene-visible={String(intro.isSceneVisible)}
        data-scene-mounted={String(intro.isSceneMounted)}
        data-restart-interactive={String(intro.isRestartInteractive)}
        data-restart-locked={String(intro.restartLocked)}
        data-inactivity-active={String(intro.inactivityActive)}
        data-inactivity-paused={String(intro.inactivityPaused)}
        data-inactivity-remaining-ms={String(Math.round(intro.inactivityRemainingMs))}
        data-inactivity-timed-out={String(intro.inactivityTimedOut)}
        data-character-skipped={String(intro.characterSkipped)}
        data-character-visible={String(showCharacter)}
        data-character-mode={characterAssetMode}
        data-character-pose={characterPose}
        data-character-height-units={String(CHARACTER_TARGET_HEIGHT)}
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

        <div className="sd-intro-atmosphere" aria-hidden="true" />
        <div className="sd-intro-grid" aria-hidden="true" />
        <div className="sd-intro-scanlines" aria-hidden="true" />
        <div className="sd-intro-sweep" aria-hidden="true" />

        {/* Discreet Sound Toggle + Skip Intro controls */}
        <div className="sd-top-controls">
          <button
            type="button"
            className="sd-sound-btn"
            onClick={toggleSound}
            data-sound-toggle="true"
            data-sound-muted={String(soundMuted)}
            aria-label={soundMuted ? "Enable sound effects" : "Mute sound effects"}
            aria-pressed={!soundMuted}
          >
            {soundMuted ? <VolumeX size={13} aria-hidden="true" /> : <Volume2 size={13} aria-hidden="true" />}
            <span>{soundMuted ? "Muted" : "Audio"}</span>
          </button>
          <button
            type="button"
            className={`sd-skip-btn ${intro.isReturningVisitor ? "is-returning" : ""}`}
            onClick={intro.skipIntro}
            data-skip-intro="true"
            aria-label="Skip intro animation"
          >
            Skip Intro
          </button>
        </div>

        {/* Minimal top HUD */}
        <div className="sd-intro-bar sd-intro-bar-top" aria-hidden="true">
          <span>
            <span
              className={`sd-intro-led ${
                isOnline
                  ? "sd-intro-led-online"
                  : isBooting || intro.state === "SHUTDOWN"
                    ? "sd-intro-led-ready"
                    : intro.state === "POWER_OFF" || isDarkTransition
                      ? "sd-intro-led-off"
                      : ""
              }`}
            />
            <span className="sd-hud-text-desktop">{hudStatus}</span>
            <span className="sd-hud-text-mobile">{hudStatusMobile}</span>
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
                introState={intro.state}
                visibleBootCount={intro.visibleBootCount}
                restartElapsedMs={intro.restartElapsedMs}
                restartLocked={intro.restartLocked}
                showCharacter={showCharacter}
                characterWalkActive={characterWalkActive}
                characterPose={characterPose}
                audioEngine={audioRef.current}
                onWalkComplete={intro.completeCharacterWalk}
                onInteractComplete={intro.completeCharacterInteract}
                onLanguageSelect={handleLanguageSelect}
                onCharacterAssetMode={setCharacterAssetMode}
                onRestartClick={intro.startRestart}
              />
            </div>
          )}

          {/* Accessible responsive HTML fallback mounted strictly on mobile (<=720px) to avoid duplicate desktop DOM */}
          {isLanguageSelect && isCompactTouch && (
            <div className="sd-lang-mobile-fallback">
              <MonitorLanguageUI onSelect={handleLanguageSelect} variant="fallback" />
            </div>
          )}

          {isTextPhase && (
            <div
              className={`sd-type-stage ${intro.textSubPhase === "text_fade" ? "is-fading" : ""}`}
              aria-label={phrase.text}
            >
              <p className="sd-type-text" lang={activeLang} aria-hidden="true">
                <span>{preText}</span>
                {highlightText && (
                  <span className="sd-type-highlight">{highlightText}</span>
                )}
                <span>{postText}</span>
                <span className="sd-type-cursor" />
              </p>
              <span className="sr-only" lang={activeLang}>
                {phrase.text}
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
                    : `${Math.min(100, (intro.restartElapsedMs / 6_500) * 100).toFixed(1)}%`
                  : intro.state === "WAITING_FOR_RESTART"
                    ? `${Math.max(
                        0,
                        Math.min(100, (intro.inactivityRemainingMs / intro.inactivityDurationMs) * 100),
                      ).toFixed(1)}%`
                    : `${(intro.progress * 100).toFixed(1)}%`,
              }}
            />
          </div>
          <div className="sd-intro-bar-row">
            <span>STATE: {intro.state}</span>
            <span>{centerBottomStatus}</span>
            <span>
              {intro.isRestartingOrOnline
                ? `${(intro.restartElapsedMs / 1000).toFixed(1).padStart(4, "0")}s`
                : intro.state === "WAITING_FOR_RESTART"
                  ? `${idleSec}s / ${idleTotalSec}s`
                  : `${elapsedSec}s / ${totalSec}s`}
            </span>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
