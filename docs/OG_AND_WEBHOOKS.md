# Dynamic Edge OG Cards & Webhooks Reference

## 1. Edge OG Endpoint (`GET /api/og`)

Implemented in [`functions/api/og.ts`](../functions/api/og.ts) backed by the zero-dependency pure-JS RFC 2083 PNG encoder [`functions/_lib/og-png.ts`](../functions/_lib/og-png.ts):
- Returns **`Content-Type: image/png`** (`600×315`, valid `89 50 4E 47 0D 0A 1A 0A` signature, `IEND` chunk) compatible with X/Twitter, Discord, and WhatsApp.
- Cached at the edge (`Cache-Control: public, max-age=3600, s-maxage=86400`, `X-Content-Type-Options: nosniff`) with `302` fallback to `https://bald.dog/images/og-default.png`.
- Note: handler implements `GET` (not `HEAD`).

```
/api/og?type=record&title=Metal%20Slug&subtitle=@cjbaezilla%20·%20%231&metric=284,500%20PTS&tag=1CC%20Verified
```

Supported `type` values: `record` (`#FF8A00`), `bounty` (`#FF2A85`), `clan` (`#06B6D4`), `gotw` (`#FF8A00`), `milestone` (`#FAFAFA`).

For client-side downloads, [`src/lib/share-card-png.ts`](../src/lib/share-card-png.ts) renders a `1200×630` Canvas PNG (`downloadShareCardPng({ kicker, title, subtitle, metric, accentColor, filename })`).

## 2. Community Event Webhook API (`POST /api/community-event`)

- Implemented in [`functions/api/community-event.ts`](../functions/api/community-event.ts) and dispatched fire-and-forget from [`src/lib/community-events.ts`](../src/lib/community-events.ts).
- Validates the caller's Supabase session JWT against `${SUPABASE_URL}/auth/v1/user` (rejects missing/invalid tokens with `401`).
- Event routing: `bounty_created`/`bounty_settled` → `#🎯community-bounties`, `clan_created`/`clan_tier_up` → `#🤖guilds`, `milestone_rank`/`milestone_streak` → `#🍿milestones`, `content_reported` → `#⛔moderation`.
- All webhook messages are **English-only** with `allowed_mentions: { parse: [] }`.

See [`docs/DISCORD_WEBHOOKS.md`](DISCORD_WEBHOOKS.md) for the complete channel inventory and Cloudflare Pages secrets.
