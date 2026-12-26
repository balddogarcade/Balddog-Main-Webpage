# Dynamic Edge OG Cards & Webhooks Reference

## 1. Edge OG Endpoint (`GET /api/og`)

Implemented in [`functions/api/og.ts`](../functions/api/og.ts) backed by the zero-dependency pure-JS RFC 2083 PNG encoder [`functions/_lib/og-png.ts`](../functions/_lib/og-png.ts) with an embedded **`5×7` pixel-arcade bitmap font** (rendering `kicker`, `title`, `subtitle`, `metric`, and `tag`):
- Returns **`Content-Type: image/png`** (`600×315`, valid `89 50 4E 47 0D 0A 1A 0A` signature, `IEND` chunk) compatible with X/Twitter, Discord, and WhatsApp.
- Wired into `functions/_lib/clan-handler.ts` (`type=clan`), `functions/_lib/u-handler.ts` (`type=milestone`; `buildProfileOgPayload()` redacts `bio`, `global_points`, and `total_1cc` from OG tags, JSON-LD, and `/api/og` params when `profile.is_private === true`), and `functions/_lib/replays-handler.ts` (`type=record`). `functions/_lib/og-meta.ts` emits `og:image:type="image/png"`.
- Cached at the edge (`Cache-Control: public, max-age=3600, s-maxage=86400`, `X-Content-Type-Options: nosniff`) with `302` fallback to `https://bald.dog/images/og-default.png`.
- Note: handler implements `GET` (not `HEAD`).

```
/api/og?type=record&title=Metal%20Slug&subtitle=@cjbaezilla%20·%20%231&metric=284,500%20PTS&tag=1CC%20Verified
```

Supported `type` values: `record` (`#FF8A00`), `bounty` (`#FF2A85`), `clan` (`#06B6D4`), `gotw` (`#FF8A00`), `milestone` (`#FAFAFA`), `pulse` (`#FF2A85`), `collections` (`#FF8A00`).

For client-side downloads, [`src/lib/share-card-png.ts`](../src/lib/share-card-png.ts) renders a `1200×630` Canvas PNG (`downloadShareCardPng({ kicker, title, subtitle, metric, accentColor, filename })`) wired into **Post-Match**, **Public Profile** (always visible), **Clan Detail** (*Mecha Card PNG*), and **BountyCard** (*WANTED PNG*).

## 2. Community Event Webhook API (`POST /api/community-event`)

- Implemented in [`functions/api/community-event.ts`](../functions/api/community-event.ts) and dispatched fire-and-forget from [`src/lib/community-events.ts`](../src/lib/community-events.ts).
- Validates the caller's Supabase session JWT via `getSupabasePublicConfig(context.env)` against `${supabaseUrl}/auth/v1/user` (returns `500` if Supabase env vars are missing, `401` on missing/invalid tokens).
- Applies per-user rate limiting (**`6` events / `5 min`**, returning `429`), strips Discord mentions/channels, clamps lengths, restricts URLs to `https://bald.dog/...`, and formats embeds via `buildCommunityEventEmbed()` (`functions/_lib/community-event-templates.ts`).
- `milestone_rank` compares real `global_points` before/after 1CC submission via `get_my_global_points()` (never mixing AP with rank points).
- Event routing: `bounty_created`/`bounty_settled` → `#🎯community-bounties`, `clan_created`/`clan_tier_up` → `#🤖guilds`, `milestone_rank`/`milestone_streak` → `#🍿milestones`, `content_reported` → `#⛔moderation`.
- All webhook messages are **English-only** with `allowed_mentions: { parse: [] }`.

See [`docs/DISCORD_WEBHOOKS.md`](DISCORD_WEBHOOKS.md) for the complete channel inventory and Cloudflare Pages secrets.
