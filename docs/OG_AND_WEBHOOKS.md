# Dynamic Edge OG Cards & Webhooks Reference

## 1. Edge OG Endpoint (`GET /api/og`)

Implemented in [`functions/api/og.ts`](../functions/api/og.ts) with `1200×630` arcade styling and edge caching (`Cache-Control: public, max-age=3600, s-maxage=86400`):

```
/api/og?type=record&title=Metal%20Slug&subtitle=@cjbaezilla%20·%20%231&metric=284,500%20PTS&tag=1CC%20Verified
```

Supported `type` values: `record`, `bounty`, `clan`, `gotw`, `milestone`.

## 2. Discord Webhooks Summary

See [`docs/DISCORD_WEBHOOKS.md`](DISCORD_WEBHOOKS.md) for the complete mapping of all 5 channels, Cloudflare Pages Secrets, pinned welcome messages, and the **English-only** webhook posting policy.
