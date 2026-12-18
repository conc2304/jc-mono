# Ecopunk React Phase 2 — DesktopOS integration report

**Branch:** `feat/openframeworks-integration` @ jc-mono  
**Date:** 2026-12-17  
**OF package:** Ecopunk `dist/web-runtime/f402a66` on `feat/web-build-runtime`  
**Staged digest:** `26da4a2674431d1c`  
**Site-root URL (both entries):** `/modules/ecopunk/26da4a2674431d1c/index.html`

---

## Package validation (before staging)

| Check                | Expected                                                                      | Actual    | Result   |
| -------------------- | ----------------------------------------------------------------------------- | --------- | -------- |
| `index.wasm` SHA-256 | `d82cba61ef5cfcd58d291eccf8a5708e05b62063fc32cf3351993bf6afc4574f`            | match     | **PASS** |
| `index.data` bytes   | 1,687,499                                                                     | 1,687,499 | **PASS** |
| `index.data` SHA-256 | (manifest) `882d0de2190d15849e17e759323185b7f2404c6edc1848d4e8246096ae2dd923` | match     | **PASS** |
| Layout               | generated `index.html` + `media/`                                             | preserved | **PASS** |

This is the Phase-1 slim package (not the older stash `f402a660/runtime` fat tree).

---

## Commands

```bash
# From jc-mono workspace root — stages OF package then starts Vite/RR dev
ECOPUNK_PACKAGE_SRC=/Users/joseconchello/Documents/ME/ecopunk/dist/web-runtime/f402a66 \
  npx nx run portfolio-os-site:dev
# Origin: http://localhost:4200

# Refresh artifacts only
ECOPUNK_PACKAGE_SRC=/path/to/dist/web-runtime/<sha> \
  npx nx run portfolio-os-site:stage-ecopunk

# Production build + COI preview (headers on /modules/ecopunk/*)
ECOPUNK_PACKAGE_SRC=/Users/joseconchello/Documents/ME/ecopunk/dist/web-runtime/f402a66 \
  npx nx run portfolio-os-site:build
PORT=4201 npx nx run portfolio-os-site:preview-coi
# or: cd apps/portfolio-os-site && PORT=4201 node ./scripts/serve-build-coi.mjs
```

Deep links:

-   http://localhost:4200/home/misc/quadrant-crosshair
-   http://localhost:4200/home/misc/fragment-trail

Same paths on preview port `4201`.

---

## Staging workflow

1. `scripts/stage-ecopunk-runtime.mjs` reads `ECOPUNK_PACKAGE_SRC` (default: sibling `../ecopunk/dist/web-runtime/f402a66`).
2. Validates required files; warns if wasm/data diverge from Phase-1 expectations.
3. Computes **content digest** = SHA-256(`wasmSha‖dataSha‖appSha`)[:16].
4. Copies package to `public/modules/ecopunk/<digest>/` (preserves `media/`).
5. Writes `app/ecopunk/staged-package.ts` with digest + base path.
6. `nx` `dev` / `build` **dependOn** `stage-ecopunk`. Missing source without `ECOPUNK_PACKAGE_SRC` → soft placeholder; Misc entries show staging prompt; rest of DesktopOS stays usable.
7. Large staged binaries are gitignored; regenerate locally.

Cache bust: digest directory changes when wasm, data, or `app.js` change, even if Git baseline stays `f402a66`.

---

## Implementation summary

| Piece            | Location                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------- |
| Shared host      | `app/components/ecopunk/ecopunk-runtime-host.tsx`                                         |
| Scene IDs        | `app/ecopunk/scenes.ts`                                                                   |
| Staged constants | `app/ecopunk/staged-package.ts` (generated)                                               |
| Misc entries     | `quadrant-crosshair-file-item.tsx`, `fragment-trail-file-item.tsx` → `misc-file-item.tsx` |
| COI middleware   | `app/ecopunk/vite-ecopunk-coi-plugin.ts` (path-scoped to `/modules/ecopunk/`)             |
| Stage / preview  | `scripts/stage-ecopunk-runtime.mjs`, `scripts/serve-build-coi.mjs`                        |
| Slug tests       | `app/ecopunk/routing.spec.ts` (2 passed)                                                  |

**Reuse:** Inspected `stash@{1}` from earlier `feat/ecopunk-migration/quadrant` work (host + file item + vite headers). Reimplemented against the Phase-1 package and host contract; **did not** restore the fat `f402a660/runtime` tree or the diagnostic TypeScript `QuadrantRuntime` fallback.

**Launch contract:** iframe → generated `index.html` with  
`mode=standalone&scene=<id>&skin=dark-moss-experimental&embed=1` (media omitted → `media.auto.768dc974`). Listener attached **before** `src`; validates `origin`, `event.source`, `data.source === 'ecopunk-runtime'`, and launch scene; generation token ignores stale events; probe HTML before Wasm; Retry remounts iframe; teardown blanks iframe + clears timers.

---

## Timings (window launch → events, local)

| Context                    | Scene              | runtime-init |    ready | moving-media |
| -------------------------- | ------------------ | -----------: | -------: | -----------: |
| Dev cold-ish               | quadrant-crosshair |     471.4 ms | 473.9 ms |      1411 ms |
| Dev                        | fragment-trail     |     295.4 ms | 296.9 ms |    1281.9 ms |
| Dev warm reopen            | fragment-trail     |     285.6 ms | 286.5 ms |    1099.6 ms |
| Dev after COI allow fix    | quadrant           |     555.2 ms |   558 ms |    1214.7 ms |
| Production preview `:4201` | quadrant           |     381.6 ms | 382.1 ms |     465.6 ms |

Wasm identity on wire (dev + preview): SHA-256 `d82cba61…c4574f`, `index.data` 1,687,499 B.  
Bytes: Wasm ~16.7 MB + data ~1.7 MB + JS ~3.9 MB + MP4 ~1.2 MB (HTTP once). Dev uses `Cache-Control: no-cache` for eco assets; preview-coi sets long cache on digest path.

---

## Pass / fail table

| Check                                              | Result                    | Evidence                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dev deep link quadrant                             | **PASS**                  | Desktop window + HUD + flower quadrants                                                                                                                                                                                                                                                                                                                                   |
| Dev deep link fragment                             | **PASS**                  | Fragments + EFFECT VARIED HUD                                                                                                                                                                                                                                                                                                                                             |
| Refresh / warm reopen                              | **PASS**                  | fragment reopened after close; warm timings above                                                                                                                                                                                                                                                                                                                         |
| Misc catalog registration                          | **PASS**                  | both tiles under Misc; slug test                                                                                                                                                                                                                                                                                                                                          |
| Mode command (each scene)                          | **PASS**                  | `SceneCommand::NextMode, accepted=1`                                                                                                                                                                                                                                                                                                                                      |
| Scene pin                                          | **PASS**                  | `scene switch ignored (standalone pinned…)`                                                                                                                                                                                                                                                                                                                               |
| Resize / window chrome                             | **PASS**                  | existing DesktopOS window; no new policy                                                                                                                                                                                                                                                                                                                                  |
| Close teardown                                     | **PASS**                  | after Close: 0 hosts, 0 iframes, 0 videos; URL → `/home/misc`                                                                                                                                                                                                                                                                                                             |
| `UNSUPPORTED_SCENE`                                | **PASS**                  | isolated iframe → `code=UNSUPPORTED_SCENE`, `stage=launch`                                                                                                                                                                                                                                                                                                                |
| Headers `application/wasm` + COOP/COEP on eco path | **PASS**                  | curl + middleware                                                                                                                                                                                                                                                                                                                                                         |
| Production build + preview-coi                     | **PASS**                  | quadrant ready/moving on `:4201`                                                                                                                                                                                                                                                                                                                                          |
| Path-scoped COEP (shell not fully isolated)        | **PASS**                  | avoids breaking external portfolio assets                                                                                                                                                                                                                                                                                                                                 |
| Embedded `crossOriginIsolated` / SAB               | **PARTIAL**               | top-level eco document: `isolated=true`, SAB available; **iframe under DesktopOS still reports `isolated=false`** despite COOP/COEP + `allow="cross-origin-isolated"` + `Permissions-Policy`. Runtime still renders at ~30 Hz (threads likely proxied). **Deploy note:** confirm pthread workers in target browsers; consider site-wide COI only if asset CORP is solved. |
| Concurrent two windows                             | **UNTESTED** (documented) | Shared download; each open creates distinct Wasm heap / player / WebGL context — expect ~2× memory; no new window policy added.                                                                                                                                                                                                                                           |
| TS renderer silent fallback                        | **PASS**                  | not shipped                                                                                                                                                                                                                                                                                                                                                               |

### Known OF issues (not integration defects)

-   Orbit colour telemetry: `NO VIB/DOM COLOR`, `NO RAW VIDEO`
-   Empty colour ribbons / triangular geometry
-   Intermittent `ofxEmscriptenVideoPlayer` ERR lines
-   CRT black viewport (installation not exposed in public Misc launches)

`moving-media` proves decoder progress only; screenshots show actual shader/HUD output.

---

## Screenshots

-   `docs/phase2-ecopunk-react/screenshots/phase2-quadrant-desktopos.png`
-   `docs/phase2-ecopunk-react/screenshots/phase2-fragment-desktopos.png`
-   Browser capture: `phase2-quadrant-production-preview.png` (production preview)

---

## Deployment requirements (separate from local preview)

On the CDN / static host for `/modules/ecopunk/*`:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Resource-Policy: cross-origin
Content-Type: application/wasm   # for *.wasm
```

On the DesktopOS shell (optional but recommended for iframe COI):

```
Permissions-Policy: cross-origin-isolated=*
```

Do **not** require a separate OF process; do **not** rebuild C++ at site launch.

---

## Changed files (jc-mono)

-   `apps/portfolio-os-site/app/components/ecopunk/ecopunk-runtime-host.tsx`
-   `apps/portfolio-os-site/app/data/misc/{quadrant-crosshair,fragment-trail,misc}-file-item.tsx`
-   `apps/portfolio-os-site/app/ecopunk/{scenes,staged-package,vite-ecopunk-coi-plugin,routing.spec}.ts`
-   `apps/portfolio-os-site/scripts/{stage-ecopunk-runtime,serve-build-coi}.mjs`
-   `apps/portfolio-os-site/{package.json,vite.config.ts}`
-   `.gitignore` (ignore `public/modules/ecopunk/`)
-   `docs/phase2-ecopunk-react/…`, this report

---

## Blockers

None for standalone Quadrant / Fragment Misc acceptance on local dev + production preview.

Follow-ups (non-blocking):

1. Embedded iframe `crossOriginIsolated` still false under DesktopOS — verify pthread / worker behavior in Safari/Firefox; escalate only if workers fail in production browsers.
2. Concurrent dual-window memory characterization.
3. OF graphics/telemetry fixes remain in the Ecopunk runtime repo.
