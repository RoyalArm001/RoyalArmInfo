"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CHARACTER_ENTER_DURATION_MS,
  CHARACTER_WALK_DURATION_MS,
  createInitialMachine,
  ERROR_404_DURATION_MS,
  INACTIVITY_TIMEOUT_MS,
  isRestartInteractiveState,
  isRestartSequenceState,
  isSceneVisibleState,
  mapStateToLegacyPhase,
  ROOM_REVEAL_DURATION_MS,
  transitionMachine,
  type IntroMachineSnapshot,
  type IntroPhase,
  type IntroState,
  type SelectedLanguage,
  type TransitionMeta,
} from "./stateMachine";

export {
  CHARACTER_ENTER_DURATION_MS,
  CHARACTER_WALK_DURATION_MS,
  ERROR_404_DURATION_MS,
  INACTIVITY_TIMEOUT_MS,
  ROOM_REVEAL_DURATION_MS,
  type IntroPhase,
  type IntroState,
  type SelectedLanguage,
};

export const INTRO_SEEN_KEY = "sd-intro-seen";

export const LOCALIZED_TYPEWRITER: Record<
  SelectedLanguage,
  { text: string; highlight: string }
> = {
  hy: {
    text: "Փորձեք ինքներդ կարգավորել համակարգիչը։",
    highlight: "ինքներդ",
  },
  en: {
    text: "Try fixing the computer yourself.",
    highlight: "yourself",
  },
  ru: {
    text: "Попробуйте настроить компьютер самостоятельно.",
    highlight: "самостоятельно",
  },
};

export const ARMENIAN_TEXT = LOCALIZED_TYPEWRITER.hy.text;
export const ARMENIAN_HIGHLIGHT = LOCALIZED_TYPEWRITER.hy.highlight;
export const ARMENIAN_CHARS = Array.from(ARMENIAN_TEXT);

const TYPE_CHAR_MS = 64;
const TYPE_DURATION_MS = ARMENIAN_CHARS.length * TYPE_CHAR_MS;

export const RESTART_TIMELINE = {
  SHUTDOWN_END_MS: 1_500, // 1.5s shutdown
  POWER_OFF_END_MS: 2_500, // 1.0s power off
  BOOT_END_MS: 6_500, // 4.0s boot sequence
  ONLINE_HOLD_END_MS: 8_000, // 1.5s online hold
  SCENE_FADE_END_MS: 9_100, // 1.1s smooth fade out
  TYPE_END_MS: 9_100 + TYPE_DURATION_MS,
  TEXT_HOLD_END_MS: 9_100 + TYPE_DURATION_MS + 2_000,
  TEXT_FADE_END_MS: 9_100 + TYPE_DURATION_MS + 2_900,
} as const;

export interface DiagnosticMessage {
  id: string;
  atMs: number;
  tag: string;
  text: string;
  severity: "info" | "warn" | "error";
}

// Concise diagnostic lines engineered to fit cleanly without ellipsis truncation inside 328px panel.
export const DIAGNOSTIC_MESSAGES: DiagnosticMessage[] = [
  { id: "boot", atMs: 0, tag: "INIT", text: "Socket -> 127.0.0.1:443", severity: "info" },
  { id: "dns", atMs: 650, tag: "DNS", text: "No upstream DNS reply", severity: "warn" },
  { id: "ping", atMs: 1_350, tag: "ICMP", text: "4/4 probes lost (100%)", severity: "error" },
  { id: "http", atMs: 2_100, tag: "HTTP", text: "GET / — fault 404 offline", severity: "error" },
  { id: "diag", atMs: 2_900, tag: "DIAG", text: "Escalating to rack console", severity: "warn" },
  { id: "hold", atMs: 3_550, tag: "FSM", text: "Opening recovery bay", severity: "info" },
];

export interface BootMessage {
  atMs: number;
  text: string;
}

export const BOOT_MESSAGES: BootMessage[] = [
  { atMs: 2_650, text: "[ OK ] Power Supply Initialized" },
  { atMs: 3_150, text: "[ OK ] CPU Initialized" },
  { atMs: 3_650, text: "[ OK ] Memory Check Passed" },
  { atMs: 4_150, text: "[ OK ] Storage Mounted" },
  { atMs: 4_650, text: "[ OK ] Network Interfaces UP" },
  { atMs: 5_150, text: "[ OK ] Firewall Loaded" },
  { atMs: 5_650, text: "[ OK ] Web Server Started" },
  { atMs: 6_120, text: "[ OK ] Portfolio Loaded" },
];

type TextSubPhase = "none" | "scene_fade" | "armenian_type" | "armenian_hold" | "text_fade";

function markIntroSeen() {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export interface IntroControllerOptions {
  durationMs?: number;
  roomRevealMs?: number;
  inactivityMs?: number;
  onSceneReveal?: () => void;
  onOnline?: () => void;
  onMainReady?: () => void;
}

export interface IntroControllerState {
  /** Exact 12-state canonical machine state. */
  state: IntroState;
  /** Monotonic transition counter for duplicate/race verification. */
  transitionSeq: number;
  /** True when user clicked RESTART within 5s and skipped future character states. */
  characterSkipped: boolean;
  /** True when 5s inactivity timer expired without clicking RESTART. */
  inactivityTimedOut: boolean;
  /** Legacy phase alias consumed by preserved 3D scene components. */
  phase: IntroPhase;
  textSubPhase: TextSubPhase;
  elapsedMs: number;
  durationMs: number;
  progress: number;
  /** Remaining milliseconds on the separate 5s inactivity timer. */
  inactivityRemainingMs: number;
  inactivityDurationMs: number;
  inactivityActive: boolean;
  inactivityPaused: boolean;
  isRestartInteractive: boolean;
  selectedLanguage: SelectedLanguage | null;
  restartElapsedMs: number;
  restartLocked: boolean;
  isReturningVisitor: boolean;
  isSceneVisible: boolean;
  isSceneMounted: boolean;
  isRestartingOrOnline: boolean;
  typedCharCount: number;
  visibleLogs: DiagnosticMessage[];
  visibleBootCount: number;
  /** Triggered when visitor clicks the 3D monitor RESTART button (including interrupting walk). */
  startRestart: () => void;
  /** Called once character finishes walking to the workstation and stops cleanly. */
  completeCharacterWalk: () => void;
  /** Called once character finishes clicking RESTART on the monitor (opens LANGUAGE_SELECTION). */
  completeCharacterInteract: () => void;
  /** Confirms language selection (or proceeds from LANGUAGE_SELECTION stub) to SHUTDOWN. */
  selectLanguageAndRestart: (lang?: SelectedLanguage) => void;
  skipIntro: () => void;
  reset: () => void;
}

export function useIntroController(
  options: IntroControllerOptions = {},
): IntroControllerState {
  const {
    durationMs = ERROR_404_DURATION_MS,
    roomRevealMs = ROOM_REVEAL_DURATION_MS,
    inactivityMs = INACTIVITY_TIMEOUT_MS,
    onSceneReveal,
    onOnline,
    onMainReady,
  } = options;

  const [machine, setMachine] = useState<IntroMachineSnapshot>(() => createInitialMachine(0));
  const [textSubPhase, setTextSubPhase] = useState<TextSubPhase>("none");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [inactivityRemainingMs, setInactivityRemainingMs] = useState(inactivityMs);
  const [inactivityActive, setInactivityActive] = useState(false);
  const [inactivityPaused, setInactivityPaused] = useState(false);
  const [restartElapsedMs, setRestartElapsedMs] = useState(0);
  const [typedCharCount, setTypedCharCount] = useState(0);
  const [isReturningVisitor, setIsReturningVisitor] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const machineRef = useRef<IntroMachineSnapshot>(machine);
  const startRef = useRef(0);
  const phase1RafRef = useRef(0);
  const phase1TimerRef = useRef(0);
  const revealTimerRef = useRef(0);
  const charEnterTimerRef = useRef(0);
  const restartStartRef = useRef<number | null>(null);
  const restartRafRef = useRef(0);
  const restartTimersRef = useRef<number[]>([]);
  const revealFiredRef = useRef(false);
  const onlineFiredRef = useRef(false);
  const mainFiredRef = useRef(false);
  const actionHandledRef = useRef(false);

  // Separate pausable 5-second inactivity timer refs.
  const inactivityRafRef = useRef(0);
  const inactivityTimerRef = useRef(0);
  const inactivityElapsedRef = useRef(0);
  const inactivitySegmentStartRef = useRef<number | null>(null);
  const inactivityDoneRef = useRef(false);
  const inactivityRunningRef = useRef(false);

  const revealCbRef = useRef(onSceneReveal);
  const onlineCbRef = useRef(onOnline);
  const mainCbRef = useRef(onMainReady);
  revealCbRef.current = onSceneReveal;
  onlineCbRef.current = onOnline;
  mainCbRef.current = onMainReady;

  const commitTransition = useCallback((to: IntroState, meta?: TransitionMeta): boolean => {
    const prev = machineRef.current;
    const next = transitionMachine(prev, to, {
      atMs: Math.round(performance.now()),
      ...meta,
    });
    if (next === prev) return false;
    machineRef.current = next;
    setMachine(next);
    return true;
  }, []);

  const clearInactivityTimer = useCallback(() => {
    window.cancelAnimationFrame(inactivityRafRef.current);
    window.clearTimeout(inactivityTimerRef.current);
    inactivityRafRef.current = 0;
    inactivityTimerRef.current = 0;
    inactivitySegmentStartRef.current = null;
    inactivityRunningRef.current = false;
  }, []);

  const stopAllLoops = useCallback(() => {
    window.cancelAnimationFrame(phase1RafRef.current);
    window.clearTimeout(phase1TimerRef.current);
    window.clearTimeout(revealTimerRef.current);
    window.clearTimeout(charEnterTimerRef.current);
    clearInactivityTimer();
    window.cancelAnimationFrame(restartRafRef.current);
    for (const id of restartTimersRef.current) window.clearTimeout(id);
    restartTimersRef.current = [];
  }, [clearInactivityTimer]);

  const enterMainReady = useCallback(() => {
    stopAllLoops();
    inactivityDoneRef.current = true;
    actionHandledRef.current = true;
    markIntroSeen();
    setInactivityActive(false);
    setInactivityPaused(false);
    setTextSubPhase("none");
    setRestartElapsedMs(RESTART_TIMELINE.TEXT_FADE_END_MS);
    commitTransition("PORTFOLIO", { reason: "complete_or_skip" });
    if (!mainFiredRef.current) {
      mainFiredRef.current = true;
      mainCbRef.current?.();
    }
  }, [stopAllLoops, commitTransition]);

  const skipIntro = useCallback(() => {
    enterMainReady();
  }, [enterMainReady]);

  const fireInactivityTimeout = useCallback(() => {
    if (inactivityDoneRef.current || actionHandledRef.current) return;
    if (document.hidden) return;
    if (machineRef.current.state !== "WAITING_FOR_RESTART") return;

    inactivityDoneRef.current = true;
    clearInactivityTimer();
    inactivityElapsedRef.current = inactivityMs;
    setInactivityRemainingMs(0);
    setInactivityActive(false);
    setInactivityPaused(false);

    // Do NOT restart automatically; spawn character off-frame right -> begin walking sequence.
    const entered = commitTransition("CHARACTER_ENTER", {
      reason: "inactivity_timeout_5s",
      inactivityTimedOut: true,
      characterSkipped: false,
    });
    if (entered) {
      window.clearTimeout(charEnterTimerRef.current);
      charEnterTimerRef.current = window.setTimeout(() => {
        if (machineRef.current.state === "CHARACTER_ENTER" && !actionHandledRef.current) {
          commitTransition("CHARACTER_WALK", { reason: "entrance_started" });
        }
      }, CHARACTER_ENTER_DURATION_MS);
    }
  }, [clearInactivityTimer, commitTransition, inactivityMs]);

  const startInactivitySegment = useCallback(() => {
    if (inactivityDoneRef.current || actionHandledRef.current) return;
    if (machineRef.current.state !== "WAITING_FOR_RESTART") return;

    if (document.hidden) {
      clearInactivityTimer();
      setInactivityActive(true);
      setInactivityPaused(true);
      return;
    }

    const remaining = Math.max(0, inactivityMs - inactivityElapsedRef.current);
    if (remaining <= 0) {
      fireInactivityTimeout();
      return;
    }

    clearInactivityTimer();
    inactivityRunningRef.current = true;
    inactivitySegmentStartRef.current = performance.now();
    setInactivityActive(true);
    setInactivityPaused(false);
    setInactivityRemainingMs(remaining);

    // Fallback wall-clock timer paired with rAF UI countdown.
    inactivityTimerRef.current = window.setTimeout(fireInactivityTimeout, remaining);

    let lastUiPush = 0;
    const tickInactivity = (now: number) => {
      if (!inactivityRunningRef.current || inactivitySegmentStartRef.current === null) return;
      if (document.hidden || machineRef.current.state !== "WAITING_FOR_RESTART") return;
      const segElapsed = Math.max(0, now - inactivitySegmentStartRef.current);
      const totalElapsed = Math.min(inactivityMs, inactivityElapsedRef.current + segElapsed);
      if (totalElapsed >= inactivityMs) {
        fireInactivityTimeout();
        return;
      }
      if (now - lastUiPush >= 65) {
        lastUiPush = now;
        setInactivityRemainingMs(Math.max(0, inactivityMs - totalElapsed));
      }
      inactivityRafRef.current = window.requestAnimationFrame(tickInactivity);
    };

    inactivityRafRef.current = window.requestAnimationFrame(tickInactivity);
  }, [clearInactivityTimer, fireInactivityTimeout, inactivityMs]);

  const pauseInactivityTimer = useCallback(() => {
    if (!inactivityRunningRef.current || inactivitySegmentStartRef.current === null) {
      if (machineRef.current.state === "WAITING_FOR_RESTART" && !inactivityDoneRef.current) {
        setInactivityPaused(true);
      }
      return;
    }
    const segElapsed = Math.max(0, performance.now() - inactivitySegmentStartRef.current);
    inactivityElapsedRef.current = Math.min(inactivityMs, inactivityElapsedRef.current + segElapsed);
    clearInactivityTimer();
    setInactivityRemainingMs(Math.max(0, inactivityMs - inactivityElapsedRef.current));
    setInactivityPaused(true);
  }, [clearInactivityTimer, inactivityMs]);

  // Pause inactivity timing whenever browser tab is hidden; resume cleanly when visible.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (machineRef.current.state !== "WAITING_FOR_RESTART") return;
      if (inactivityDoneRef.current || actionHandledRef.current) return;
      if (document.hidden) {
        pauseInactivityTimer();
      } else {
        startInactivitySegment();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pauseInactivityTimer, startInactivitySegment]);

  // Visitor clicks RESTART on the 3D monitor during WAITING_FOR_RESTART OR while the
  // character is entering/walking/stopped: gracefully interrupt and open LANGUAGE_SELECTION.
  const startRestart = useCallback(() => {
    if (actionHandledRef.current) return;
    if (!isRestartInteractiveState(machineRef.current.state)) return;

    const interruptedChar = machineRef.current.state !== "WAITING_FOR_RESTART";
    actionHandledRef.current = true;
    inactivityDoneRef.current = true;
    window.clearTimeout(charEnterTimerRef.current);
    clearInactivityTimer();
    setInactivityActive(false);
    setInactivityPaused(false);

    commitTransition("LANGUAGE_SELECTION", {
      reason: interruptedChar ? "user_interrupted_character" : "user_restart_click",
      characterSkipped: true,
      inactivityTimedOut: machineRef.current.inactivityTimedOut,
    });
  }, [clearInactivityTimer, commitTransition]);

  const completeCharacterWalk = useCallback(() => {
    if (machineRef.current.state !== "CHARACTER_WALK" || actionHandledRef.current) return;
    commitTransition("CHARACTER_INTERACT", { reason: "arrived_at_workstation" });
  }, [commitTransition]);

  const completeCharacterInteract = useCallback(() => {
    if (machineRef.current.state !== "CHARACTER_INTERACT" || actionHandledRef.current) return;
    actionHandledRef.current = true;
    // Do NOT start server shutdown yet — open LANGUAGE_SELECTION while character stays beside desk.
    commitTransition("LANGUAGE_SELECTION", {
      reason: "character_clicked_restart",
      characterSkipped: false,
      inactivityTimedOut: true,
    });
  }, [commitTransition]);

  // Executes preserved SHUTDOWN -> POWER_OFF -> BOOT -> ONLINE -> Armenian text -> PORTFOLIO sequence.
  const selectLanguageAndRestart = useCallback(
    (lang?: SelectedLanguage) => {
      if (restartStartRef.current !== null) return;
      if (machineRef.current.state !== "LANGUAGE_SELECTION") return;
      if (machineRef.current.restartTriggered) return;

      if (lang) {
        try {
          localStorage.setItem("sd-portfolio-lang", lang);
        } catch {
          // ignore
        }
      }
      const committed = commitTransition("SHUTDOWN", {
        reason: lang ? `language_selected_${lang}` : "language_continue",
        restartTriggered: true,
        selectedLanguage: lang ?? null,
      });
      if (!committed) return;

      stopAllLoops();
      restartStartRef.current = performance.now();
      onlineFiredRef.current = false;
      setRestartElapsedMs(0);

      if (prefersReduced) {
        setRestartElapsedMs(RESTART_TIMELINE.TYPE_END_MS);
        setTypedCharCount(ARMENIAN_CHARS.length);
        commitTransition("POWER_OFF", { reason: "reduced_motion" });
        commitTransition("BOOT", { reason: "reduced_motion" });
        commitTransition("ONLINE", { reason: "reduced_motion" });
        setTextSubPhase("armenian_hold");
        return;
      }

      setTypedCharCount(0);
      setTextSubPhase("none");

      const schedule: [number, () => void][] = [
        [
          RESTART_TIMELINE.SHUTDOWN_END_MS,
          () => {
            commitTransition("POWER_OFF", { reason: "shutdown_complete" });
          },
        ],
        [
          RESTART_TIMELINE.POWER_OFF_END_MS,
          () => {
            commitTransition("BOOT", { reason: "power_off_complete" });
          },
        ],
        [
          RESTART_TIMELINE.BOOT_END_MS,
          () => {
            commitTransition("ONLINE", { reason: "boot_complete" });
            if (!onlineFiredRef.current) {
              onlineFiredRef.current = true;
              onlineCbRef.current?.();
            }
          },
        ],
        [
          RESTART_TIMELINE.ONLINE_HOLD_END_MS,
          () => {
            setTextSubPhase("scene_fade");
          },
        ],
        [
          RESTART_TIMELINE.SCENE_FADE_END_MS,
          () => {
            window.cancelAnimationFrame(restartRafRef.current);
            for (const id of restartTimersRef.current) window.clearTimeout(id);
            restartTimersRef.current = [];
            setTextSubPhase("armenian_type");
          },
        ],
      ];

      restartTimersRef.current = schedule.map(([atMs, fn]) =>
        window.setTimeout(() => {
          setRestartElapsedMs((prev) => Math.max(prev, atMs));
          fn();
        }, atMs),
      );

      let lastPush = 0;
      const tickRestart = (now: number) => {
        if (restartStartRef.current === null) return;
        const ms = Math.max(0, now - restartStartRef.current);

        if (ms >= RESTART_TIMELINE.SCENE_FADE_END_MS) {
          window.cancelAnimationFrame(restartRafRef.current);
          setRestartElapsedMs(RESTART_TIMELINE.SCENE_FADE_END_MS);
          setTextSubPhase("armenian_type");
          return;
        }

        if (now - lastPush >= 48) {
          lastPush = now;
          setRestartElapsedMs(ms);
          // Step strictly in order through VALID_TRANSITIONS even after a lagged frame.
          if (ms >= RESTART_TIMELINE.SHUTDOWN_END_MS) {
            commitTransition("POWER_OFF", { reason: "raf_sync" });
          }
          if (ms >= RESTART_TIMELINE.POWER_OFF_END_MS) {
            commitTransition("BOOT", { reason: "raf_sync" });
          }
          if (ms >= RESTART_TIMELINE.BOOT_END_MS) {
            const wentOnline = commitTransition("ONLINE", { reason: "raf_sync" });
            if (wentOnline && !onlineFiredRef.current) {
              onlineFiredRef.current = true;
              onlineCbRef.current?.();
            }
          }
          if (ms >= RESTART_TIMELINE.ONLINE_HOLD_END_MS) {
            setTextSubPhase((prev) => (prev === "none" ? "scene_fade" : prev));
          }
        }
        restartRafRef.current = window.requestAnimationFrame(tickRestart);
      };

      restartRafRef.current = window.requestAnimationFrame(tickRestart);
    },
    [commitTransition, prefersReduced, stopAllLoops],
  );

  // Localized cinematic typewriter transition (preserved between ONLINE and PORTFOLIO).
  useEffect(() => {
    const activeLang: SelectedLanguage = machineRef.current.selectedLanguage ?? "hy";
    const activeLen = Array.from(LOCALIZED_TYPEWRITER[activeLang].text).length;

    if (textSubPhase === "armenian_type") {
      setTypedCharCount(0);
      let cancelled = false;
      let startAt = 0;
      let rafId = 0;
      let finishTimer = 0;

      const startTimer = window.setTimeout(() => {
        if (cancelled) return;
        startAt = performance.now();
        let lastCount = -1;
        const step = (now: number) => {
          if (cancelled) return;
          const elapsed = Math.max(0, now - startAt);
          const count = Math.min(activeLen, Math.floor(elapsed / TYPE_CHAR_MS) + 1);
          if (count !== lastCount) {
            lastCount = count;
            setTypedCharCount(count);
            setRestartElapsedMs(RESTART_TIMELINE.SCENE_FADE_END_MS + elapsed);
          }
          if (count >= activeLen) {
            finishTimer = window.setTimeout(() => {
              if (!cancelled) setTextSubPhase("armenian_hold");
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

    if (textSubPhase === "armenian_hold") {
      setTypedCharCount(activeLen);
      const timer = window.setTimeout(() => {
        setRestartElapsedMs(RESTART_TIMELINE.TEXT_HOLD_END_MS);
        setTextSubPhase("text_fade");
      }, 2_000);
      return () => window.clearTimeout(timer);
    }

    if (textSubPhase === "text_fade") {
      setTypedCharCount(activeLen);
      const timer = window.setTimeout(() => {
        enterMainReady();
      }, prefersReduced ? 600 : 900);
      return () => window.clearTimeout(timer);
    }
  }, [textSubPhase, prefersReduced, enterMainReady]);

  const startPhase1 = useCallback(() => {
    stopAllLoops();
    const initial = createInitialMachine(Math.round(performance.now()));
    machineRef.current = initial;
    setMachine(initial);
    setTextSubPhase("none");

    startRef.current = performance.now();
    revealFiredRef.current = false;
    onlineFiredRef.current = false;
    mainFiredRef.current = false;
    restartStartRef.current = null;
    actionHandledRef.current = false;
    inactivityDoneRef.current = false;
    inactivityElapsedRef.current = 0;

    setElapsedMs(0);
    setInactivityRemainingMs(inactivityMs);
    setInactivityActive(false);
    setInactivityPaused(false);
    setRestartElapsedMs(0);
    setTypedCharCount(0);

    const enterWaitingForRestart = () => {
      if (machineRef.current.state !== "ROOM_REVEAL") return;
      const moved = commitTransition("WAITING_FOR_RESTART", { reason: "room_reveal_complete" });
      if (!moved) return;
      // Separate 5-second inactivity timer starts ONLY once RESTART button is fully interactive.
      inactivityElapsedRef.current = 0;
      startInactivitySegment();
    };

    const finishError404 = () => {
      if (revealFiredRef.current) return;
      revealFiredRef.current = true;
      window.cancelAnimationFrame(phase1RafRef.current);
      window.clearTimeout(phase1TimerRef.current);
      setElapsedMs(durationMs);

      const revealed = commitTransition("ROOM_REVEAL", { reason: "error_404_elapsed" });
      if (!revealed) return;
      revealCbRef.current?.();

      // Wait for smooth room reveal transition before marking button interactive & starting 5s timer.
      revealTimerRef.current = window.setTimeout(enterWaitingForRestart, roomRevealMs);
    };

    // Exact 4.0s fallback timer so even slow GPUs trigger the reveal right at 00:04.
    phase1TimerRef.current = window.setTimeout(finishError404, durationMs);

    let lastPush = 0;
    const tick = (now: number) => {
      const nextElapsed = Math.min(durationMs, Math.max(0, now - startRef.current));
      if (nextElapsed >= durationMs) {
        finishError404();
        return;
      }
      if (now - lastPush >= 60) {
        lastPush = now;
        setElapsedMs(nextElapsed);
      }
      phase1RafRef.current = window.requestAnimationFrame(tick);
    };

    phase1RafRef.current = window.requestAnimationFrame(tick);
  }, [commitTransition, durationMs, inactivityMs, roomRevealMs, startInactivitySegment, stopAllLoops]);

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

    startPhase1();
    return () => {
      mq.removeEventListener("change", sync);
      stopAllLoops();
    };
  }, [startPhase1, stopAllLoops]);

  const phase = mapStateToLegacyPhase(machine.state, textSubPhase);
  const progress = durationMs > 0 ? Math.min(1, elapsedMs / durationMs) : 1;
  const visibleLogs = DIAGNOSTIC_MESSAGES.filter((entry) => entry.atMs <= elapsedMs);
  const visibleBootCount =
    machine.state === "BOOT"
      ? BOOT_MESSAGES.filter((m) => m.atMs <= restartElapsedMs).length
      : machine.state === "ONLINE" || textSubPhase === "scene_fade"
        ? BOOT_MESSAGES.length
        : 0;

  const isRestartInteractive = isRestartInteractiveState(machine.state) && !machine.restartTriggered;
  const isSceneVisible =
    isSceneVisibleState(machine.state) &&
    textSubPhase !== "scene_fade" &&
    textSubPhase !== "armenian_type" &&
    textSubPhase !== "armenian_hold" &&
    textSubPhase !== "text_fade";

  // Defer mounting the WebGL scene until ROOM_REVEAL so shader compilation NEVER stalls
  // the exact 4.0-second wall-clock ERROR_404 timer on slower GPUs or SwiftShader.
  const isSceneMounted =
    machine.state !== "ERROR_404" &&
    machine.state !== "PORTFOLIO" &&
    textSubPhase !== "armenian_type" &&
    textSubPhase !== "armenian_hold" &&
    textSubPhase !== "text_fade";

  return {
    state: machine.state,
    transitionSeq: machine.transitionSeq,
    characterSkipped: machine.characterSkipped,
    inactivityTimedOut: machine.inactivityTimedOut,
    phase,
    textSubPhase,
    elapsedMs,
    durationMs,
    progress,
    inactivityRemainingMs,
    inactivityDurationMs: inactivityMs,
    inactivityActive,
    inactivityPaused,
    isRestartInteractive,
    selectedLanguage: machine.selectedLanguage,
    restartElapsedMs,
    restartLocked: !isRestartInteractive,
    isReturningVisitor,
    isSceneVisible,
    isSceneMounted,
    isRestartingOrOnline: isRestartSequenceState(machine.state) || textSubPhase !== "none",
    typedCharCount,
    visibleLogs,
    visibleBootCount,
    startRestart,
    completeCharacterWalk,
    completeCharacterInteract,
    selectLanguageAndRestart,
    skipIntro,
    reset: startPhase1,
  };
}
