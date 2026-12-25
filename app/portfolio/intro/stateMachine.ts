// Centralized animation state machine for the RoyalArmInfo interactive intro.
// Prevents duplicate transitions, race conditions, and multiple restart actions.

export type IntroState =
  | "ERROR_404"
  | "ROOM_REVEAL"
  | "WAITING_FOR_RESTART"
  | "CHARACTER_ENTER"
  | "CHARACTER_WALK"
  | "CHARACTER_INTERACT"
  | "LANGUAGE_SELECTION"
  | "SHUTDOWN"
  | "POWER_OFF"
  | "BOOT"
  | "ONLINE"
  | "PORTFOLIO";

export type SelectedLanguage = "hy" | "en" | "ru";

// Legacy phase alias kept strictly for compatibility with untouched 3D scene components.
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

export const ERROR_404_DURATION_MS = 4_000;
export const ROOM_REVEAL_DURATION_MS = 1_000;
export const INACTIVITY_TIMEOUT_MS = 5_000;
export const CHARACTER_ENTER_DURATION_MS = 180;
export const CHARACTER_WALK_DURATION_MS = 3_600;

export const VALID_TRANSITIONS: Record<IntroState, readonly IntroState[]> = {
  ERROR_404: ["ROOM_REVEAL", "PORTFOLIO"],
  ROOM_REVEAL: ["WAITING_FOR_RESTART", "PORTFOLIO"],
  WAITING_FOR_RESTART: ["LANGUAGE_SELECTION", "CHARACTER_ENTER", "PORTFOLIO"],
  CHARACTER_ENTER: ["CHARACTER_WALK", "LANGUAGE_SELECTION", "PORTFOLIO"],
  CHARACTER_WALK: ["CHARACTER_INTERACT", "LANGUAGE_SELECTION", "PORTFOLIO"],
  CHARACTER_INTERACT: ["LANGUAGE_SELECTION", "PORTFOLIO"],
  LANGUAGE_SELECTION: ["SHUTDOWN", "PORTFOLIO"],
  SHUTDOWN: ["POWER_OFF", "PORTFOLIO"],
  POWER_OFF: ["BOOT", "PORTFOLIO"],
  BOOT: ["ONLINE", "PORTFOLIO"],
  ONLINE: ["PORTFOLIO"],
  PORTFOLIO: [],
};

export interface StateHistoryEntry {
  from: IntroState | null;
  to: IntroState;
  seq: number;
  atMs: number;
  reason: string;
}

export interface IntroMachineSnapshot {
  state: IntroState;
  transitionSeq: number;
  characterSkipped: boolean;
  inactivityTimedOut: boolean;
  restartTriggered: boolean;
  selectedLanguage: SelectedLanguage | null;
  history: StateHistoryEntry[];
}

export interface TransitionMeta {
  reason?: string;
  atMs?: number;
  characterSkipped?: boolean;
  inactivityTimedOut?: boolean;
  restartTriggered?: boolean;
  selectedLanguage?: SelectedLanguage | null;
}

export function createInitialMachine(atMs = 0): IntroMachineSnapshot {
  return {
    state: "ERROR_404",
    transitionSeq: 1,
    characterSkipped: false,
    inactivityTimedOut: false,
    restartTriggered: false,
    selectedLanguage: null,
    history: [{ from: null, to: "ERROR_404", seq: 1, atMs, reason: "init" }],
  };
}

export function canTransition(from: IntroState, to: IntroState): boolean {
  if (from === to) return false;
  return VALID_TRANSITIONS[from].includes(to);
}

/**
 * Pure guarded transition. Returns the exact same snapshot reference if the
 * requested transition is duplicated or disallowed by VALID_TRANSITIONS.
 */
export function transitionMachine(
  snapshot: IntroMachineSnapshot,
  to: IntroState,
  meta: TransitionMeta = {},
): IntroMachineSnapshot {
  if (!canTransition(snapshot.state, to)) return snapshot;
  // Never allow duplicate restart entries once shutdown/boot sequence has begun.
  if (to === "SHUTDOWN" && snapshot.restartTriggered) return snapshot;

  const seq = snapshot.transitionSeq + 1;
  const entry: StateHistoryEntry = {
    from: snapshot.state,
    to,
    seq,
    atMs: meta.atMs ?? 0,
    reason: meta.reason ?? "auto",
  };

  return {
    state: to,
    transitionSeq: seq,
    characterSkipped: meta.characterSkipped ?? snapshot.characterSkipped,
    inactivityTimedOut: meta.inactivityTimedOut ?? snapshot.inactivityTimedOut,
    restartTriggered:
      meta.restartTriggered ?? (to === "SHUTDOWN" ? true : snapshot.restartTriggered),
    selectedLanguage:
      meta.selectedLanguage !== undefined
        ? meta.selectedLanguage
        : snapshot.selectedLanguage,
    history: [...snapshot.history.slice(-24), entry],
  };
}

export function isSceneVisibleState(state: IntroState): boolean {
  return (
    state === "ROOM_REVEAL" ||
    state === "WAITING_FOR_RESTART" ||
    state === "CHARACTER_ENTER" ||
    state === "CHARACTER_WALK" ||
    state === "CHARACTER_INTERACT" ||
    state === "LANGUAGE_SELECTION" ||
    state === "SHUTDOWN" ||
    state === "POWER_OFF" ||
    state === "BOOT" ||
    state === "ONLINE"
  );
}

export function isRestartInteractiveState(state: IntroState): boolean {
  // Visitor can click RESTART during waiting AND gracefully interrupt the character sequence.
  return (
    state === "WAITING_FOR_RESTART" ||
    state === "CHARACTER_ENTER" ||
    state === "CHARACTER_WALK" ||
    state === "CHARACTER_INTERACT"
  );
}

export function isRedFaultBlinkingState(state: IntroState): boolean {
  return (
    state === "ERROR_404" ||
    state === "ROOM_REVEAL" ||
    state === "WAITING_FOR_RESTART" ||
    state === "CHARACTER_ENTER" ||
    state === "CHARACTER_WALK" ||
    state === "CHARACTER_INTERACT" ||
    state === "LANGUAGE_SELECTION"
  );
}

export function isRestartSequenceState(state: IntroState): boolean {
  return (
    state === "SHUTDOWN" ||
    state === "POWER_OFF" ||
    state === "BOOT" ||
    state === "ONLINE"
  );
}

export function mapStateToLegacyPhase(
  state: IntroState,
  textSubPhase: "none" | "scene_fade" | "armenian_type" | "armenian_hold" | "text_fade",
): IntroPhase {
  if (state === "PORTFOLIO") return "main_ready";
  if (textSubPhase !== "none") return textSubPhase;
  switch (state) {
    case "ERROR_404":
      return "error_404";
    case "ROOM_REVEAL":
    case "WAITING_FOR_RESTART":
    case "CHARACTER_ENTER":
    case "CHARACTER_WALK":
    case "CHARACTER_INTERACT":
    case "LANGUAGE_SELECTION":
      return "server_scene";
    case "SHUTDOWN":
      return "shutdown";
    case "POWER_OFF":
      return "power_off";
    case "BOOT":
      return "booting";
    case "ONLINE":
      return "online";
  }
}

export function getPhaseGroupLabel(state: IntroState): string {
  switch (state) {
    case "ERROR_404":
      return "PHASE_01";
    case "ROOM_REVEAL":
    case "WAITING_FOR_RESTART":
      return "PHASE_02";
    case "CHARACTER_ENTER":
    case "CHARACTER_WALK":
    case "CHARACTER_INTERACT":
      return "CHARACTER";
    case "LANGUAGE_SELECTION":
      return "LANG_SELECT";
    case "SHUTDOWN":
    case "POWER_OFF":
    case "BOOT":
    case "ONLINE":
      return "PHASE_03";
    case "PORTFOLIO":
      return "PORTFOLIO";
  }
}
