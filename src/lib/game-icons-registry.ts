import { addIcon, type IconifyIcon } from "@iconify/react";
import {
  GAME_ICONS_DATA,
  type RegisteredGameIconName,
} from "./game-icons-data";

export type { RegisteredGameIconName };

let initialized = false;

export function ensureGameIconsRegistered(): void {
  if (initialized) return;
  initialized = true;

  for (const [name, icon] of Object.entries(GAME_ICONS_DATA)) {
    const data: IconifyIcon = {
      body: icon.body,
      width: icon.width,
      height: icon.height,
    };
    addIcon(`game-icons:${name}`, data);
  }
}
