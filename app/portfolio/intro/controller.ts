"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Reusable intro animation state machine.
// Phase 01: error_404 (~10s fullscreen fault intro)
// Phase 02: server_scene (ERROR 404 shifts left, interactive 3D rack + monitor reveal right)
// Phase 03: shutdown (0-1.5s) -> power_off (1.5-2.5s) -> booting (2.5-6.0s) -> online (6.0-7.5s)
// Phase 04: scene_fade -> armenian_type -> armenian_hold (2s) -> text_fade -> main_ready
export type IntroPhase =
  | "error_404"
  | "server_scene"
  | "shutdown"
  | "power_off"
  | "booting"
  | "online"
  | "scene_fade"
  | "armenian_type"
  | "armenian_hold"
  | "text_fade"
  | "main_ready";

export const ERROR_404_DURATION_MS = 10_000;
export const INTRO_SEEN_KEY = "sd-intro-seen";

export const ARMENIAN_TEXT = "Փորձեք ինքներդ կարգավորել համակարգիչը։";
export const ARMENIAN_HIGHLIGHT = "ինքներդ";
export const ARMENIAN_CHARS = Array.from(ARMENIAN_TEXT);

const TYPE_CHAR_MS = 68;
const TYPE_DURATION_MS = ARMENIAN_CHARS.length * TYPE_CHAR_MS;

export const RESTART_TIMELINE = {
  SHUTDOWN_END_MS: 1_500,
  POWER_OFF_END_MS: 2_500,
  BOOT_END_MS: 6_000,
  ONLINE_HOLD_END_MS: 7_500, // Hold online state for 1.5s
  SCENE_FADE_END_MS: 8_600, // Smooth 1.1s fade out of 3D hardware
  TYPE_END_MS: 8_600 + TYPE_DURATION_MS,
  TEXT_HOLD_END_MS: 8_600 + TYPE_DURATION_MS + 2_000, // Hold completed sentence 2.0s
  TEXT_FADE_END_MS: 8_600 + TYPE_DURATION_MS + 2_900, // Smooth 0.9s fade out into container
} as const;

export interface DiagnosticMessage {
  id: string;
  atMs: number;
  tag: string;
  text: string;
  severity: "info" | "warn" | "error";
}

export const DIAGNOSTIC_MESSAGES: DiagnosticMessage[] = [
  { id: "boot", atMs: 0, tag: "INIT", text: "Opening socket to primary node [127.0.0.1:443] ...", severity: "info" },
  { id: "dns", atMs: 1_200, tag: "DNS", text: "Resolving host records ... no upstream response", severity: "warn" },
  { id: "ping", atMs: 2_600, tag: "ICMP", text: "Echo probe seq=1..4 — 100% packet loss", severity: "error" },
  { id: "tls", atMs: 4_100, tag: "TLS", text: "Handshake stalled waiting for server ACK", severity: "warn" },
  { id: "http", atMs: 5_800, tag: "HTTP", text: "GET / — simulated fault 404 (host offline)", severity: "error" },
  { id: "diag", atMs: 7_500, tag: "DIAG", text: "Link verification failed — holding fault viewport", severity: "error" },
  { id: "hold", atMs: 9_200, tag: "FSM", text: "Hold window complete — shifting to hardware view", severity: "info" },
];

export interface BootMessage {
  atMs: number;
  text: string;
}

export const BOOT_MESSAGES: BootMessage[] = [
  { atMs: 2_680, text: "[ OK ] Power Supply Initialized" },
  { atMs: 3_100, text: "[ OK ] CPU Initialized" },
  { atMs: 3_520, text: "[ OK ] Memory Check Passed" },
  { atMs: 3_940, text: "[ OK ] Storage Mounted" },
  { atMs: 4_360, text: "[ OK ] Network Interfaces UP" },
  { atMs: 4_780, text: "[ OK ] Firewall Loaded" },
  { atMs: 5_200, text: "[ OK ] Web Server Started" },
  { atMs: 5_620, text: "[ OK ] Portfolio Loaded" },
];

const POST_RESTART_ORDER: IntroPhase[] = [
  "shutdown",
  "power_off",
  "booting",
  "online",
  "scene_fade",
  "armenian_type",
  "armenian_hold",
  "text_fade",
  "main_ready",
];

function phaseForRestartElapsed(ms: number): IntroPhase {
  if (ms < RESTART_TIMELINE.SHUTDOWN_END_MS) return "shutdown";
  if (ms < RESTART_TIMELINE.POWER_OFF_END_MS) return "power_off";
  if (ms < RESTART_TIMELINE.BOOT_END_MS) return "booting";
  if (ms < RESTART_TIMELINE.ONLINE_HOLD_END_MS) return "online";
  if (ms < RESTART_TIMELINE.SCENE_FADE_END_MS) return "scene_fade";
  return "armenian_type";
}

function markIntroSeen() {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export interface IntroControllerOptions {
  durationMs?: number;
  onSceneReveal?: () => void;
  onOnline?: () => void;
  onMainReady?: () => void;
}

export interface IntroControllerState {
  phase: IntroPhase;
  elapsedMs: number;
  durationMs: number;
  progress: number;
  restartElapsedMs: number;
  restartLocked: boolean;
  isReturningVisitor: boolean;
  isSceneVisible: boolean;
  isSceneMounted: boolean;
  isRestartingOrOnline: boolean;
  typedCharCount: number;
  visibleLogs: DiagnosticMessage[];
  visibleBootCount: number;
  startRestart: () => void;
  skipIntro: () => void;
  reset: () => void;
}

export function useIntroController(
  options: IntroControllerOptions = {},
): IntroControllerState {
  const { durationMs = ERROR_404_DURATION_MS, onSceneReveal, onOnline, onMainReady } = options;

  const [phase, setPhase] = useState<IntroPhase>("error_404");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [restartElapsedMs, setRestartElapsedMs] = useState(0);
  const [typedCharCount, setTypedCharCount] = useState(0);
  const [restartLocked, setRestartLocked] = useState(false);
  const [isReturningVisitor, setIsReturningVisitor] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const startRef = useRef(0);
  const phase1RafRef = useRef(0);
  const restartStartRef = useRef<number | null>(null);
  const restartRafRef = useRef(0);
  const restartTimersRef = useRef<number[]>([]);
  const revealFiredRef = useRef(false);
  const onlineFiredRef = useRef(false);
  const mainFiredRef = useRef(false);

  const revealCbRef = useRef(onSceneReveal);
  const onlineCbRef = useRef(onOnline);
  const mainCbRef = useRef(onMainReady);
  revealCbRef.current = onSceneReveal;
  onlineCbRef.current = onOnline;
  mainCbRef.current = onMainReady;

  const stopAllLoops = useCallback(() => {
    window.cancelAnimationFrame(phase1RafRef.current);
    window.cancelAnimationFrame(restartRafRef.current);
    for (const id of restartTimersRef.current) window.clearTimeout(id);
    restartTimersRef.current = [];
  }, []);

  const enterMainReady = useCallback(() => {
    stopAllLoops();
    markIntroSeen();
    setRestartLocked(true);
    setRestartElapsedMs(RESTART_TIMELINE.TEXT_FADE_END_MS);
    setPhase("main_ready");
    if (!mainFiredRef.current) {
      mainFiredRef.current = true;
      mainCbRef.current?.();
    }
  }, [stopAllLoops]);

  const skipIntro = useCallback(() => {
    enterMainReady();
  }, [enterMainReady]);

  const startRestart = useCallback(() => {
    if (restartStartRef.current !== null) return;
    if (!revealFiredRef.current) return;

    stopAllLoops();
    restartStartRef.current = performance.now();
    onlineFiredRef.current = false;
    setRestartLocked(true);
    setRestartElapsedMs(0);

    // Accessible reduced-motion shortcut: skip heavy 3D flash transitions straight to text hold -> main container.
    if (prefersReduced) {
      setRestartElapsedMs(RESTART_TIMELINE.TYPE_END_MS);
      setTypedCharCount(ARMENIAN_CHARS.length);
      setPhase("armenian_hold");
      return;
    }

    setTypedCharCount(0);
    setPhase("shutdown");

    // Guaranteed ordered hardware phase boundaries even on slow/mobile GPUs.
    // Typewriter, 2.0s hold, and 0.9s fade run in a dedicated phase effect AFTER WebGL unmounts
    // so GPU teardown never eats into the typing or 2.0s reading hold.
    const schedule: [number, IntroPhase, (() => void)?][] = [
      [RESTART_TIMELINE.SHUTDOWN_END_MS, "power_off"],
      [RESTART_TIMELINE.POWER_OFF_END_MS, "booting"],
      [
        RESTART_TIMELINE.BOOT_END_MS,
        "online",
        () => {
          if (!onlineFiredRef.current) {
            onlineFiredRef.current = true;
            onlineCbRef.current?.();
          }
        },
      ],
      [RESTART_TIMELINE.ONLINE_HOLD_END_MS, "scene_fade"],
      [
        RESTART_TIMELINE.SCENE_FADE_END_MS,
        "armenian_type",
        () => {
          stopAllLoops();
        },
      ],
    ];

    restartTimersRef.current = schedule.map(([atMs, nextPhase, sideEffect]) =>
      window.setTimeout(() => {
        setRestartElapsedMs((prev) => Math.max(prev, atMs));
        setPhase((prev) => {
          if (prev === "main_ready") return prev;
          const prevIdx = POST_RESTART_ORDER.indexOf(prev);
          const nextIdx = POST_RESTART_ORDER.indexOf(nextPhase);
          return nextIdx >= prevIdx ? nextPhase : prev;
        });
        sideEffect?.();
      }, atMs),
    );

    let lastPush = 0;
    const tickRestart = (now: number) => {
      if (restartStartRef.current === null) return;
      const ms = Math.max(0, now - restartStartRef.current);

      if (ms >= RESTART_TIMELINE.SCENE_FADE_END_MS) {
        stopAllLoops();
        setRestartElapsedMs(RESTART_TIMELINE.SCENE_FADE_END_MS);
        setPhase((prev) => {
          if (prev === "main_ready") return prev;
          const prevIdx = POST_RESTART_ORDER.indexOf(prev);
          const nextIdx = POST_RESTART_ORDER.indexOf("armenian_type");
          return nextIdx >= prevIdx ? "armenian_type" : prev;
        });
        return;
      }

      if (now - lastPush >= 48) {
        lastPush = now;
        setRestartElapsedMs(ms);
        const target = phaseForRestartElapsed(ms);
        setPhase((prev) => {
          if (prev === "main_ready") return prev;
          const prevIdx = POST_RESTART_ORDER.indexOf(prev);
          const nextIdx = POST_RESTART_ORDER.indexOf(target);
          return nextIdx >= prevIdx ? target : prev;
        });
      }
      restartRafRef.current = window.requestAnimationFrame(tickRestart);
    };

    restartRafRef.current = window.requestAnimationFrame(tickRestart);
  }, [prefersReduced, stopAllLoops]);

  // Phase 04 independent post-unmount timing so WebGL teardown never skips characters or the 2.0s hold.
  useEffect(() => {
    if (phase === "armenian_type") {
      setTypedCharCount(0);
      let cancelled = false;
      let startAt = 0;
      let rafId = 0;
      let finishTimer = 0;

      // Defer clock start by one frame so WebGL unmount settles cleanly before character 1 renders.
      const startTimer = window.setTimeout(() => {
        if (cancelled) return;
        startAt = performance.now();
        let lastCount = -1;
        const step = (now: number) => {
          if (cancelled) return;
          const elapsed = Math.max(0, now - startAt);
          const count = Math.min(ARMENIAN_CHARS.length, Math.floor(elapsed / TYPE_CHAR_MS) + 1);
          if (count !== lastCount) {
            lastCount = count;
            setTypedCharCount(count);
            setRestartElapsedMs(RESTART_TIMELINE.SCENE_FADE_END_MS + elapsed);
          }
          if (count >= ARMENIAN_CHARS.length) {
            finishTimer = window.setTimeout(() => {
              if (!cancelled) setPhase("armenian_hold");
            }, TYPE_CHAR_MS);
            return;
          }
          rafId = window.requestAnimationFrame(step);
        };
        rafId = window.requestAnimationFrame(step);
      }, 120);

      return () => {
        cancelled = true;
        window.clearTimeout(startTimer);
        window.clearTimeout(finishTimer);
        window.cancelAnimationFrame(rafId);
      };
    }

    if (phase === "armenian_hold") {
      setTypedCharCount(ARMENIAN_CHARS.length);
      const timer = window.setTimeout(() => {
        setRestartElapsedMs(RESTART_TIMELINE.TEXT_HOLD_END_MS);
        setPhase("text_fade");
      }, 2_000);
      return () => window.clearTimeout(timer);
    }

    if (phase === "text_fade") {
      setTypedCharCount(ARMENIAN_CHARS.length);
      const timer = window.setTimeout(() => {
        enterMainReady();
      }, prefersReduced ? 600 : 900);
      return () => window.clearTimeout(timer);
    }
  }, [phase, prefersReduced, enterMainReady]);

  const reset = useCallback(() => {
    stopAllLoops();
    restartStartRef.current = null;
    revealFiredRef.current = false;
    onlineFiredRef.current = false;
    mainFiredRef.current = false;
    startRef.current = performance.now();
    setRestartLocked(false);
    setRestartElapsedMs(0);
    setTypedCharCount(0);
    setElapsedMs(0);
    setPhase("error_404");

    let lastPush = 0;
    const tick = (now: number) => {
      const nextElapsed = Math.min(durationMs, Math.max(0, now - startRef.current));
      if (nextElapsed >= durationMs) {
        setElapsedMs(durationMs);
        setPhase("server_scene");
        revealFiredRef.current = true;
        revealCbRef.current?.();
        return;
      }
      if (now - lastPush >= 65) {
        lastPush = now;
        setElapsedMs(nextElapsed);
      }
      phase1RafRef.current = window.requestAnimationFrame(tick);
    };
    phase1RafRef.current = window.requestAnimationFrame(tick);
  }, [durationMs, stopAllLoops]);

  useEffect(() => {
    try {
      setIsReturningVisitor(localStorage.getItem(INTRO_SEEN_KEY) === "1");
    } catch {
      // ignore
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);

    startRef.current = performance.now();
    revealFiredRef.current = false;
    onlineFiredRef.current = false;
    mainFiredRef.current = false;
    restartStartRef.current = null;
    setPhase("error_404");
    setElapsedMs(0);
    setRestartElapsedMs(0);
    setTypedCharCount(0);
    setRestartLocked(false);

    let lastPush = 0;
    const tick = (now: number) => {
      const nextElapsed = Math.min(durationMs, Math.max(0, now - startRef.current));
      if (nextElapsed >= durationMs) {
        setElapsedMs(durationMs);
        setPhase("server_scene");
        if (!revealFiredRef.current) {
          revealFiredRef.current = true;
          revealCbRef.current?.();
        }
        return;
      }
      if (now - lastPush >= 65) {
        lastPush = now;
        setElapsedMs(nextElapsed);
      }
      phase1RafRef.current = window.requestAnimationFrame(tick);
    };

    phase1RafRef.current = window.requestAnimationFrame(tick);
    return () => {
      mq.removeEventListener("change", sync);
      stopAllLoops();
    };
  }, [durationMs, stopAllLoops]);

  const progress = durationMs > 0 ? Math.min(1, elapsedMs / durationMs) : 1;
  const visibleLogs = DIAGNOSTIC_MESSAGES.filter((entry) => entry.atMs <= elapsedMs);
  const visibleBootCount =
    phase === "booting"
      ? BOOT_MESSAGES.filter((m) => m.atMs <= restartElapsedMs).length
      : phase === "online" || phase === "scene_fade"
        ? BOOT_MESSAGES.length
        : 0;

  const isSceneVisible =
    phase === "server_scene" ||
    phase === "shutdown" ||
    phase === "power_off" ||
    phase === "booting" ||
    phase === "online";

  // Unmount WebGL completely once the Armenian text sequence begins so GPU resources are freed.
  const isSceneMounted =
    phase === "server_scene" ||
    phase === "shutdown" ||
    phase === "power_off" ||
    phase === "booting" ||
    phase === "online" ||
    phase === "scene_fade" ||
    (phase === "error_404" && elapsedMs >= Math.max(0, durationMs - 2_800));

  return {
    phase,
    elapsedMs,
    durationMs,
    progress,
    restartElapsedMs,
    restartLocked,
    isReturningVisitor,
    isSceneVisible,
    isSceneMounted,
    isRestartingOrOnline:
      phase !== "error_404" && phase !== "server_scene",
    typedCharCount,
    visibleLogs,
    visibleBootCount,
    startRestart,
    skipIntro,
    reset,
  };
}
