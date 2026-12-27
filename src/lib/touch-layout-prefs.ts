// Standard Libretro Joypad bit indices (mirrors RETRO_BIT in controls.ts)
const DPAD_BIT = {
  UP: 4,
  DOWN: 5,
  LEFT: 6,
  RIGHT: 7,
} as const;

export interface TouchLayoutConfig {
  opacity: number;
  scale: number;
  dpadOffsetX: number;
  dpadOffsetY: number;
  buttonsOffsetX: number;
  buttonsOffsetY: number;
  forceShowTouch: boolean;
}

export const DEFAULT_TOUCH_LAYOUT_CONFIG: TouchLayoutConfig = {
  opacity: 0.85,
  scale: 1.0,
  dpadOffsetX: 0,
  dpadOffsetY: 0,
  buttonsOffsetX: 0,
  buttonsOffsetY: 0,
  forceShowTouch: false,
};

const STORAGE_KEY = "balddog_touch_layout_v1";

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function clampTouchLayoutConfig(
  cfg: Partial<TouchLayoutConfig>
): TouchLayoutConfig {
  return {
    opacity: clamp(cfg.opacity ?? DEFAULT_TOUCH_LAYOUT_CONFIG.opacity, 0.2, 1.0),
    scale: clamp(cfg.scale ?? DEFAULT_TOUCH_LAYOUT_CONFIG.scale, 0.75, 1.4),
    dpadOffsetX: clamp(cfg.dpadOffsetX ?? 0, -400, 400),
    dpadOffsetY: clamp(cfg.dpadOffsetY ?? 0, -400, 400),
    buttonsOffsetX: clamp(cfg.buttonsOffsetX ?? 0, -400, 400),
    buttonsOffsetY: clamp(cfg.buttonsOffsetY ?? 0, -400, 400),
    forceShowTouch: Boolean(cfg.forceShowTouch),
  };
}

export function loadTouchLayoutConfig(): TouchLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_TOUCH_LAYOUT_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TOUCH_LAYOUT_CONFIG;
    return clampTouchLayoutConfig(JSON.parse(raw) as Partial<TouchLayoutConfig>);
  } catch {
    return DEFAULT_TOUCH_LAYOUT_CONFIG;
  }
}

export function saveTouchLayoutConfig(cfg: TouchLayoutConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(clampTouchLayoutConfig(cfg))
    );
  } catch {
    // ignore quota/private mode errors
  }
}

export function resetTouchLayoutConfig(): TouchLayoutConfig {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return { ...DEFAULT_TOUCH_LAYOUT_CONFIG };
}

export interface EightWayDpadResult {
  mask: number;
  knobX: number;
  knobY: number;
}

/**
 * Computes an 8-way arcade joypad bitmask and clamped knob offset
 * matching the Balddog Android app's ArcadeEightWayDpad thresholds.
 */
export function computeEightWayDpadMask(
  dx: number,
  dy: number,
  maxRadius: number
): EightWayDpadResult {
  if (maxRadius <= 0) {
    return { mask: 0, knobX: 0, knobY: 0 };
  }
  const dist = Math.hypot(dx, dy);
  const deadzone = maxRadius * 0.18;
  const maxTravel = maxRadius * 0.6;
  const ratio = dist > maxTravel && dist > 0 ? maxTravel / dist : 1;
  const knobX = dx * ratio;
  const knobY = dy * ratio;

  if (dist < deadzone) {
    return { mask: 0, knobX, knobY };
  }

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  let mask = 0;
  if (angle >= -67.5 && angle <= 67.5) mask |= 1 << DPAD_BIT.RIGHT;
  if (angle >= 112.5 || angle <= -112.5) mask |= 1 << DPAD_BIT.LEFT;
  if (angle >= 22.5 && angle <= 157.5) mask |= 1 << DPAD_BIT.DOWN;
  if (angle >= -157.5 && angle <= -22.5) mask |= 1 << DPAD_BIT.UP;

  return { mask, knobX, knobY };
}

export interface ButtonHitbox {
  bit: number;
  cx: number;
  cy: number;
  hitR: number;
}

export interface PointerPoint {
  x: number;
  y: number;
}

/**
 * Evaluates active pointers against precomputed circular button hitboxes
 * without triggering any DOM layout reads (getBoundingClientRect).
 */
export function computeButtonClusterMask(
  pointers: Iterable<PointerPoint>,
  hitboxes: ReadonlyArray<ButtonHitbox>
): number {
  let nextMask = 0;
  for (const pos of pointers) {
    for (let i = 0; i < hitboxes.length; i++) {
      const box = hitboxes[i];
      const dx = pos.x - box.cx;
      const dy = pos.y - box.cy;
      if (dx * dx + dy * dy <= box.hitR * box.hitR) {
        nextMask |= 1 << box.bit;
      }
    }
  }
  return nextMask;
}
