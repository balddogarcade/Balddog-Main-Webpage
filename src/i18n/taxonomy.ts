import type { Locale } from "./config";

const GENRE_TRANSLATIONS: Record<string, { es: string; en: string }> = {
  "beat 'em up": { es: "Beat 'em up", en: "Beat 'em up" },
  "shoot 'em up": { es: "Shoot 'em up", en: "Shoot 'em up" },
  "shooter / flying": { es: "Shooter / Flying", en: "Shooter / Flying" },
  "run and gun": { es: "Run and Gun", en: "Run and Gun" },
  lucha: { es: "Lucha", en: "Fighting" },
  fighting: { es: "Lucha", en: "Fighting" },
  peleas: { es: "Peleas", en: "Fighting" },
  plataformas: { es: "Plataformas", en: "Platformer" },
  platform: { es: "Plataformas", en: "Platformer" },
  platformer: { es: "Plataformas", en: "Platformer" },
  disparos: { es: "Disparos", en: "Shooter" },
  shooter: { es: "Disparos", en: "Shooter" },
  deportes: { es: "Deportes", en: "Sports" },
  sports: { es: "Deportes", en: "Sports" },
  carreras: { es: "Carreras", en: "Racing" },
  racing: { es: "Carreras", en: "Racing" },
  puzle: { es: "Puzle", en: "Puzzle" },
  puzzle: { es: "Puzle", en: "Puzzle" },
  accion: { es: "Acción", en: "Action" },
  acción: { es: "Acción", en: "Action" },
  action: { es: "Acción", en: "Action" },
};

export function translateGenre(
  genre: string | null | undefined,
  locale: Locale = "es",
): string {
  if (!genre) return "";
  const trimmed = genre.trim();
  const mapped = GENRE_TRANSLATIONS[trimmed.toLowerCase()];
  return mapped ? mapped[locale] : trimmed;
}
