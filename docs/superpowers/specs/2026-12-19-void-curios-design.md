# Cartographer of the Void: side quests and curios

## Goal

Five optional side quests in `/lab`, each rewarding a collectible curio. Quests are fully hidden: the only clues are lines in existing look/scan/lock/ending text. Curios persist across visits and restarts and are shown in a new Hold instrument tab as small rotating Three.js models.

## Curios

| Id         | Name                         | Where        | How                                                                                                                                           |
| ---------- | ---------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `shard`    | Ring Shard                   | Halcyon      | After the Halcyon fragment is locked, `scan rings` again puts a side beacon on the scope (target 1.7, low band). Tune and `lock`.             |
| `compass`  | First Cartographer's Compass | Vesper Drift | `scan nebula` finds a derelict drone whose log (target 2.4) sits under Rime's high-band hum (7.4). `filter high`, tune, `lock`.               |
| `cog`      | Orrery Cog                   | The Orrery   | After the Orrery fragment is locked, `scan orrery` during the pulsar's quiet window. During the pulse the narration says the gear blurs past. |
| `ember`    | Ember Seed                   | The Choir    | After the ending, tune a minor chord (10:12:15 within 2%, e.g. 4 / 4.8 / 6) and `sing`.                                                       |
| `holotape` | Episode 404 Holotape         | Anywhere     | Type `thanks`, `thank you` or `curiosity`.                                                                                                    |

Clues: the Halcyon lock text mentions something smaller still ticking in the ice; the nebula scan text mentions a tumbling drone; the pulsar scan text mentions something rattling on the Orrery in the quiet; the ending mentions the dying star humming lower and sadder; the crawl's thank-you covers the holotape.

## Engine

-   `CurioId`, `SideBeaconId = 'shard' | 'compass'`, `CURIOS` (name, lore, model) and `SIDE_BEACONS` (signal, lock text) in `content.ts`.
-   `GameState` gains `curios: CurioId[]` and `side: SideBeaconId | null`. `activeSignal` returns the side beacon's signal when `side` is set, so the scope, `tune`, `filter` and `lock` work unchanged.
-   `side` clears on jump, on scanning a fragment body, and on lock.
-   New verbs: `hold` (aliases `inventory`, `inv`, `curios`) switches to the Hold tab; `thanks` (aliases `thank`, `curiosity`) awards the holotape.
-   After the ending, `look`, `scan`, `tune`, `focus`, `sing`, `hold`, `thanks` and `chart`/`scope` stay available at the Choir. `sing` after the ending checks the minor chord.
-   `chordError(notes, ratios)` takes ratios; `MINOR_RATIOS = [10, 12, 15]`.
-   Event `{ type: 'curio'; id }`. Collecting the fifth adds a closing log line.
-   `createInitialState(now, heardBefore, curios)`; `restart` keeps curios. `log` reports curios when any are held.
-   Main-path objectives and hints are unchanged.

## Persistence

`use-void-game` reads `void-lab-curios` (JSON array, filtered to known ids) on start and writes it on every `curio` event.

## UI

-   `InstrumentTab` adds `'hold'`; the tab row gets a third tab, Hold.
-   `instruments/curio-hold.tsx`: a counter (`n / 5 curios`) and five slots. Empty slots read "uncharted" with no clue. Found slots show the model, name and lore.
-   `instruments/curio-models.ts`: procedural models (glass prism, brass compass, gear, glowing seed, cassette) and a single shared renderer drawing each slot via scissor viewports on one canvas. Static under reduced motion. Without WebGL, slots show an SVG glyph instead.
-   Mobile: two-column slot grid.
-   Star chart: with all five curios, a gold "Cartographer's Rest" mark appears.
-   Scene: `curio` triggers a small bloom spike.

## Testing

-   Engine specs: each quest's success path, near misses (wrong timing, unfiltered, major chord after the ending), persistence through restart, holotape aliases.
-   Hold panel render test with the model module mocked.
-   Playwright: collect all five in Chrome and screenshot the Hold tab.
