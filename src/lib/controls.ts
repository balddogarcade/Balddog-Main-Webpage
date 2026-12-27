export const RETRO_BIT = {
  B: 0,
  Y: 1,
  SELECT: 2, // Coin
  START: 3,
  UP: 4,
  DOWN: 5,
  LEFT: 6,
  RIGHT: 7,
  A: 8,
  X: 9,
  L: 10,
  R: 11,
  L2: 12,
  R2: 13,
} as const;

export type ArcadeAction = keyof typeof RETRO_BIT;

const RETRO_ACTIONS = Object.keys(RETRO_BIT) as ArcadeAction[];

export const ARCADE_ACTION_LABELS: Record<ArcadeAction, string> = {
  UP: "Arriba",
  DOWN: "Abajo",
  LEFT: "Izquierda",
  RIGHT: "Derecha",
  B: "Botón 1 (B / Golpe)",
  A: "Botón 2 (A / Salto)",
  Y: "Botón 3 (Y / Especial)",
  X: "Botón 4 (X)",
  L: "Botón 5 (L)",
  R: "Botón 6 (R)",
  L2: "Botón 7 (L2 / Freno)",
  R2: "Botón 8 (R2 / Acelerador)",
  START: "Start",
  SELECT: "Ficha (Coin)",
};

export const ARCADE_ACTION_LABELS_EN: Record<ArcadeAction, string> = {
  UP: "Up",
  DOWN: "Down",
  LEFT: "Left",
  RIGHT: "Right",
  B: "Button 1 (B / Punch)",
  A: "Button 2 (A / Jump)",
  Y: "Button 3 (Y / Special)",
  X: "Button 4 (X)",
  L: "Button 5 (L)",
  R: "Button 6 (R)",
  L2: "Button 7 (L2 / Brake)",
  R2: "Button 8 (R2 / Accelerator)",
  START: "Start",
  SELECT: "Coin (Select)",
};

export function getArcadeActionLabel(
  action: ArcadeAction,
  locale: "es" | "en" = "es"
): string {
  return locale === "en"
    ? ARCADE_ACTION_LABELS_EN[action]
    : ARCADE_ACTION_LABELS[action];
}

export interface ControlBindings {
  keyboard: Record<ArcadeAction, string>;
  gamepad: Record<ArcadeAction, number>;
}

export const CONTROLS_STORAGE_KEY = "balddog_controls_v1";

export const DEFAULT_CONTROL_BINDINGS: ControlBindings = {
  keyboard: {
    UP: "ArrowUp",
    DOWN: "ArrowDown",
    LEFT: "ArrowLeft",
    RIGHT: "ArrowRight",
    B: "KeyZ",
    A: "KeyX",
    Y: "KeyA",
    X: "KeyS",
    L: "KeyQ",
    R: "KeyW",
    L2: "KeyE",
    R2: "Space",
    START: "Enter",
    SELECT: "ShiftLeft",
  },
  gamepad: {
    UP: 12,
    DOWN: 13,
    LEFT: 14,
    RIGHT: 15,
    B: 0,
    A: 1,
    Y: 2,
    X: 3,
    L: 4,
    R: 5,
    L2: 6,
    R2: 7,
    START: 9,
    SELECT: 8,
  },
};

export function loadControlBindings(): ControlBindings {
  if (typeof window === "undefined") {
    return structuredClone(DEFAULT_CONTROL_BINDINGS);
  }
  try {
    const raw = window.localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONTROL_BINDINGS);
    const parsed = JSON.parse(raw) as Partial<ControlBindings>;
    return {
      keyboard: {
        ...DEFAULT_CONTROL_BINDINGS.keyboard,
        ...(parsed.keyboard ?? {}),
      },
      gamepad: {
        ...DEFAULT_CONTROL_BINDINGS.gamepad,
        ...(parsed.gamepad ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_CONTROL_BINDINGS);
  }
}

export function saveControlBindings(bindings: ControlBindings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // ignore storage errors
  }
}

export function resetControlBindings(): ControlBindings {
  const fresh = structuredClone(DEFAULT_CONTROL_BINDINGS);
  saveControlBindings(fresh);
  return fresh;
}

export function buildJoypadMaskFromKeyboard(
  pressedCodes: Set<string>,
  bindings: ControlBindings
): number {
  let mask = 0;
  for (const action of RETRO_ACTIONS) {
    const code = bindings.keyboard[action];
    if (code && pressedCodes.has(code)) {
      mask |= 1 << RETRO_BIT[action];
    }
  }
  return mask;
}

export function buildJoypadMaskFromGamepad(
  buttons: ReadonlyArray<{ pressed: boolean }>,
  axes: ReadonlyArray<number>,
  bindings: ControlBindings
): number {
  let mask = 0;
  for (const action of RETRO_ACTIONS) {
    const btnIdx = bindings.gamepad[action];
    if (btnIdx >= 0 && btnIdx < buttons.length && buttons[btnIdx]?.pressed) {
      mask |= 1 << RETRO_BIT[action];
    }
  }
  // Analog stick fallback (deadzone 0.45)
  if (axes.length >= 2) {
    if (axes[0] < -0.45) mask |= 1 << RETRO_BIT.LEFT;
    if (axes[0] > 0.45) mask |= 1 << RETRO_BIT.RIGHT;
    if (axes[1] < -0.45) mask |= 1 << RETRO_BIT.UP;
    if (axes[1] > 0.45) mask |= 1 << RETRO_BIT.DOWN;
  }
  return mask;
}

export function formatKeyCodeLabel(code: string): string {
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code === "ArrowUp") return "↑";
  if (code === "ArrowDown") return "↓";
  if (code === "ArrowLeft") return "←";
  if (code === "ArrowRight") return "→";
  if (code === "ShiftLeft" || code === "ShiftRight") return "Shift";
  return code;
}
