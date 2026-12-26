export interface GameScoreConfig {
  lboard?: string | null;
  [key: string]: unknown;
}

export interface PublicGame {
  id: string;
  slug: string;
  title: string;
  system: string;
  cover_url: string | null;
  max_players: number;
  is_coop: boolean;
  download_count: number;
  total_play_seconds: number;
  rom_filename: string | null;
  ipfs_cid: string | null;
  sha256: string | null;
  crc32: string | null;
  size_bytes: number | null;
  max_valid_score: number | null;
  score_config: GameScoreConfig | null;
  game_name: string | null;
  adb_title: string | null;
  short_title: string | null;
  manufacturer: string | null;
  year: string | null;
  genre: string | null;
  serie: string | null;
  players: number | null;
  nplayers: string | null;
  emulator_name: string | null;
  input_controls: string | null;
  input_buttons: number | null;
  buttons_colors: string | null;
  history: string | null;
  history_copyright_long: string | null;
  youtube_video_id: string | null;
  url_image_ingame: string | null;
  url_image_title: string | null;
  url_image_marquee: string | null;
  url_image_cabinet: string | null;
  url_image_flyer: string | null;
  url_icon: string | null;
  created_at: string;
}

/**
 * Lean game projection used by listing and rankings pages so large fields
 * (`history`, `score_config`, `ipfs_cid`, `sha256`, `crc32`, etc.) are never
 * serialized into the static HTML/RSC payload.
 */
export type CatalogGameSummary = Pick<
  PublicGame,
  | "id"
  | "slug"
  | "title"
  | "system"
  | "cover_url"
  | "max_players"
  | "is_coop"
  | "download_count"
  | "total_play_seconds"
  | "rom_filename"
  | "ipfs_cid"
  | "sha256"
  | "crc32"
  | "size_bytes"
  | "manufacturer"
  | "year"
  | "genre"
  | "serie"
  | "players"
  | "nplayers"
  | "url_image_ingame"
  | "url_image_title"
  | "url_image_flyer"
  | "url_icon"
  | "created_at"
> & {
  has_leaderboard?: boolean;
};
