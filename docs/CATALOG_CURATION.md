# Catalog Curation: Collections, 1CC Difficulty & Reviews

## 1. Curated Collections
- **Official collections:** Seeded in `public.collections` (`is_official = true`).
- **Personal free list:** Every registered player gets **1 free list** (`"Mi Recreativa"`).
- **Extra public lists:** Cost **`60 AP`** burned to `burn_collection`.

## 2. Estimated 1CC Difficulty (`1.0`–`5.0`)
Calculated automatically in [`src/lib/difficulty-utils.ts`](../src/lib/difficulty-utils.ts):
- **60% real telemetry** (ratio of verified 1CC clears vs total sessions, minimum 10 sessions).
- **40% community reviews** (average of `difficulty_1cc` category ratings).

| Range | Label (ES) | Label (EN) |
|---|---|---|
| `1.0–1.9` | Accesible | Accessible |
| `2.0–2.9` | Retador | Challenging |
| `3.0–3.9` | Duro | Hard |
| `4.0–4.5` | Brutal | Brutal |
| `4.6–5.0` | Infierno 1CC | 1CC Hell |

## 3. Multi-Category Reviews & Self-Moderation
- Requires having played the game at least once.
- Four `1–5` categories: **Gameplay**, **Art / Sound**, **1CC Difficulty**, **Addiction**.
- Max comment length: `500` characters.
- Automatic `✓ Verified 1CC` badge if author holds a verified record.
- Reports go to `DISCORD_MODERATION_WEBHOOK_URL` (`#⛔moderation`). Content automatically hides at **`3` unique reports**.
