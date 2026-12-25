import { addIcon, type IconifyIcon } from "@iconify/react";
import gameIconsJson from "@iconify-json/game-icons/icons.json";

const REGISTERED_ICON_NAMES = [
  // Arcade ranks
  "joystick",
  "bow-arrow",
  "fist",
  "black-belt",
  "wizard-staff",
  "guitar",
  // Badge medals
  "crown",
  "podium-winner",
  "trophy-cup",
  "checked-shield",
  "hourglass",
  "radio-tower",
  "star-medal",
  "medal",
] as const;

export type RegisteredGameIconName = (typeof REGISTERED_ICON_NAMES)[number];

const rawIcons = (gameIconsJson as unknown as {
  icons: Record<string, { body: string; width?: number; height?: number }>;
  width?: number;
  height?: number;
}).icons;

const defaultWidth = (gameIconsJson as { width?: number }).width ?? 512;
const defaultHeight = (gameIconsJson as { height?: number }).height ?? 512;

let initialized = false;

export function ensureGameIconsRegistered(): void {
  if (initialized) return;
  initialized = true;

  for (const name of REGISTERED_ICON_NAMES) {
    const icon = rawIcons[name];
    if (!icon) continue;
    const data: IconifyIcon = {
      body: icon.body,
      width: icon.width ?? defaultWidth,
      height: icon.height ?? defaultHeight,
    };
    addIcon(`game-icons:${name}`, data);
  }
}
