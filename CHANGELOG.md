# Changelog

## 0.1.3 — 2026-12-12

### Features

- **Instant favorites panel** — favorites now store full photo data instead of IDs, so the panel opens without per-photo API calls. Legacy ID storage is migrated automatically on first launch.
- **Balanced masonry grid** — columns are sized to the window width (≈500px+ per column, up to 8 columns) with even height distribution; card order stays stable as more photos load.
- **Lightbox navigation** — prev/next via buttons and arrow keys, photographer avatar, and body scroll lock while open.
- **Pagination mode is persisted** — your choice between "load more" and infinite scroll survives restarts.

### Improvements

- Photo cards are image-only; photographer name, profile link, and favorite button appear on hover.
- New searches cancel in-flight requests, so stale results can't clobber newer ones; the search input is no longer disabled while loading.
- Photo downloads have a 30s timeout.
- Settings are merged key-by-key in Rust, so saving one key no longer wipes the rest.

### Security

- Added a Content Security Policy (scripts/styles self-only, images from Unsplash CDN, API + HMR connections allowlisted).

### Cleanup

- Removed unused code: topic photos API, `badge`/`tooltip` UI components, and the `@tauri-apps/plugin-fs` dependency.

## 0.1.2 — 2026-09-20

- CI: build macOS release for aarch64 only.
