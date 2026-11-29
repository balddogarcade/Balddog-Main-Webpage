# Changelog

All notable changes to **bald.dog ARCADE Web** (`Balddog-Main-Webpage`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Added `.github/workflows/release.yml` for SemVer tag releases with automated `CHANGELOG.md` notes, WASM artifact packaging with SHA-256 checksums, SLSA Build Provenance attestation, GitHub Release publishing, and Cloudflare Workers deployment.
- Added `.github/workflows/build-wasm.yml` for on-demand Emscripten builds of `public/wasm/fbneo.js` and `public/wasm/fbneo.wasm.gz`.

### Changed
- Updated `.github/workflows/deploy.yml` and `.github/workflows/quality.yml` to pass `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` during build and CI checks.

### Fixed
- Added `.open-next/**`, `.wrangler/**`, and `public/wasm/**` to `eslint.config.mjs` `globalIgnores` so `npm run lint` ignores generated and compiled Emscripten artifacts.

## [0.1.0] - 2026-11-29

### Added
- Initial public release of **bald.dog ARCADE** web platform on Cloudflare Workers (`@opennextjs/cloudflare`) with catalog (`/games`, `/games/[slug]`), live rooms board (`/rooms`, `/room/[id]`), public profiles (`/u/[username]`), wiki (`/wiki`), replay viewer (`.bsv.zst` / `.bsv.gz`), and Firebase Web Analytics.

[Unreleased]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/balddogarcade/Balddog-Main-Webpage/releases/tag/v0.1.0
