# Catalog Curation: Collections, 1CC Difficulty & Reviews

## 1. Curated Collections (`/collections/`)
- **Official collections:** Seeded in `public.collections` (`is_official = true`) with **6 real catalog items each** (`20261226141500_seed_official_collection_items.sql`: `1cc-para-empezar`, `clasicos-neogeo`, `joyas-pgm`).
- **Personal free list:** Every registered player gets **1 free list** (`"Mi Recreativa"`).
- **Extra public lists:** Cost **`60 AP`** burned to `burn_collection` (`create_extra_collection`).
- **UI integration:**
  - `CollectionsDirectoryView` supports `?collection=<slug>`, displays item counts, and opens a detail/editor modal where owners can remove games.
  - `SaveToCollectionButton` in `GameDetailView` lets players toggle games across their lists or create a new list inline.
  - Compact **Curated** strip at the top of `/games/` (`CatalogGrid`) links straight to official collections.

## 2. Estimated 1CC Difficulty (`1.0`–`5.0`)
Calculated automatically via `get_game_1cc_difficulty(p_game_id)` (detail view) and batch `get_games_1cc_difficulty_batch(p_game_ids[])` (catalog `GameCard` grid, zero N+1):
- Combines real 1CC clear-rate telemetry from `high_scores` and community `difficulty_1cc` averages from `game_reviews`.

| Range | Label (ES) | Label (EN) |
|---|---|---|
| `1.0–1.9` | Accesible | Accessible |
| `2.0–2.9` | Retador | Challenging |
| `3.0–3.9` | Duro | Hard |
| `4.0–4.5` | Brutal | Brutal |
| `4.6–5.0` | Infierno 1CC | 1CC Hell |

## 3. Multi-Category Reviews & Self-Moderation
- **Play-gate enforced in DB (`upsert_game_review`):** Requires at least 1 record in `public.high_scores` OR `public.match_history` (`participant_ids`) for the game; otherwise raises `PLAY_REQUIRED`.
- Four `1–5` categories: **Gameplay**, **Art / Sound**, **1CC Difficulty**, **Addiction**. Aggregated community averages (`computeReviewCategoryAverages`) and per-review 1–5 category pills render in `GameReviewsSection`.
- Max comment length: `500` characters; displays author username & DiceBear avatar.
- Automatic `✓ Verified 1CC` badge if author holds a verified record.
- **Helpful voting:** `toggle_game_review_helpful(p_review_id)` backed by `public.game_review_votes` (with authenticated `SELECT` RLS policy so active vote state persists on reload) and `helpful_count`.
- **User-owned collections management:** `CollectionsDirectoryView` provides filter tabs (`All` / `Official` / `Community` / `My lists`) and loads both public collections and the signed-in owner's private lists. Owners can edit title/description and toggle `is_public` (`update_my_collection(..., p_is_public)`), reorder items up/down (`collection_items.position` swap), or delete (`delete_my_collection`, 2-click inline confirmation) their own non-official (`is_official = false`) collections.
- **Owner deletions & review editing:** Authors can pre-fill and edit their existing game review (`Edit my review`), delete their own game reviews (`delete_my_game_review`), and delete replay comments (RLS `FOR DELETE` policy) via 2-click inline confirmation.
- **Arcade Roulette:** `RouletteNavTrigger` loads the signed-in user's `playedSlugs` (`high_scores` + `match_history`) and passes auth state; `ArcadeRouletteModal` displays a live matching candidate count before spinning, prompts guests to sign in on **Unplayed**, wires **1CC only**, **System**, **Genre**, and renders game cover art (`GameImage`).
- **Unified 1CC difficulty estimation:** Both `get_game_1cc_difficulty()` (detail page) and `get_games_1cc_difficulty_batch()` (catalog cards) share the exact same weighting formula (`clears_1cc` vs `total_play_seconds` `0.6` + `game_reviews.difficulty_1cc` `0.4`, returning `NULL` below threshold). `CatalogGrid` exposes URL-synced `?difficulty=` filtering and `?sort=difficulty_asc|difficulty_desc`.
- Reports go to `DISCORD_MODERATION_WEBHOOK_URL` (`#⛔moderation`) via `POST /api/community-event`. Content automatically hides at **`3` unique reports**.
