# Cartographer of the Void — Secret Lab Design

**Status:** approved design, pre-implementation
**Scope:** vertical slice (4 systems, 1 ending)
**Route:** `/lab` (new, hidden, lazy-loaded). Reached from the 404 easter egg's "Secret lab" button. `/led-controller` is unchanged.

## 1. Concept

A text RPG played on a ship bridge. The player is the _Tern_, a lone cartographer drone chasing a faint repeating signal ("the Choir") beyond the charted edge of a fictional universe. Each system holds a fragment of the signal; tuning a fragment cleanly reveals the next system's coordinates.

-   **Tone:** lush, cinematic, quiet awe with a little loneliness. No combat.
-   **Look:** painterly sci-fi — shaded planets, nebula particles, bloom. Bridge chrome uses augmented-ui frames.
-   **Universe:** fully fictional. The only nod to the site is the ending constellation, which outlines the 404 digits.

## 2. Vertical slice content

| #   | System             | Visual                                 | Teaches                             | Unlock condition for next jump                                            |
| --- | ------------------ | -------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------- |
| 1   | Halcyon (start)    | Amber star, ringed gas giant           | `look`, `scan`, `go`, context chips | Scan the ring → beacon fragment → `tune` to its single frequency → `lock` |
| 2   | Vesper Drift       | Blue nebula, ice moons                 | Scope with two overlapping signals  | `filter` the moon's interference band, then tune and lock                 |
| 3   | The Orrery         | Derelict megastructure around a pulsar | Star chart + timing                 | `jump` succeeds only during a quiet pulsar beat shown on the scope        |
| 4   | The Choir (ending) | Black-hole lens around a dying star    | Combination                         | Tune the three locked fragments into a harmonic chord → reveal            |

**Ending:** the Choir is earlier cartographer drones that went silent, singing their maps home. The player's chord completes the map; the camera pulls back to reveal the charted constellation, which outlines the 404 digits.

**Out of scope for the slice:** fuel or survival, inventory beyond signal fragments, mid-run saving (the slice takes about 10–15 minutes), branching endings, audio. Audio is the first planned follow-up.

## 3. Architecture

Data-driven engine with imperative renderers; no new dependencies (`three` 0.178, `d3` 7, `gsap` 3 are already installed). Bloom comes from `three/examples/jsm` (`EffectComposer`, `UnrealBloomPass`).

All code lives in `apps/portfolio-os-site/app/components/void/`.

### Units

| Unit                           | Responsibility                                                                                                                                                                                                               | Depends on       |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `engine/types.ts`              | `GameState`, `Command`, `GameEvent`, content types                                                                                                                                                                           | —                |
| `engine/content.ts`            | Systems, bodies, signal definitions, all narrative text, as typed data                                                                                                                                                       | types            |
| `engine/parser.ts`             | `parse(text) → Command` (synonyms, articles, targets); `suggest(state, partial) → string[]` for Tab completion and chips                                                                                                     | types, content   |
| `engine/signal.ts`             | Waveform sampling (sum of sines plus seeded noise); `clarity(tuning, signal, filters) → 0..1`; harmonic chord check                                                                                                          | —                |
| `engine/step.ts`               | `step(state, command) → { state, log, events }`. The full rule set; pure and deterministic given state, including a seeded RNG                                                                                               | all engine units |
| `scene/void-scene.ts`          | Three.js class: `mount(canvas)`, `showSystem(id)`, `play(event)`, `setQuality(tier)`, `dispose()`. Starfield, nebula particles, shaded planets and rings, bloom, camera flights. Owns its render loop and pauses when hidden | three            |
| `instruments/signal-scope.tsx` | D3 waveform of the current fragment versus the player's tuning, a clarity meter, and the pulsar beat track                                                                                                                   | d3, engine types |
| `instruments/star-chart.tsx`   | D3 node and edge map of charted systems and jumps; unrevealed systems shown as faint unknowns                                                                                                                                | d3, engine types |
| `console/terminal.tsx`         | Log (an `aria-live` region), prompt, context chips, Tab completion, up/down history                                                                                                                                          | engine `suggest` |
| `use-void-game.ts`             | Single source of truth. `submit(text)`: parse → step → append log → forward events to the scene through a ref                                                                                                                | engine           |
| `void-lab-page.tsx`            | Bridge layout: full-bleed canvas, bottom terminal, side instrument panel with Scope/Chart tabs                                                                                                                               | all of the above |
| `routes/lab.tsx`               | Lazy route module                                                                                                                                                                                                            | page             |

### Data flow

```
typed text or chip → parse → step(state, cmd) → { state, log, events }
   ├─ React re-renders the terminal, chips, scope and chart from state
   └─ scene.play(event): camera flight, scan pulse, jump warp, finale pull-out
```

The scene never changes game state; it only renders events, so the GPU layer is optional.

### Persistence

The only stored value is `localStorage['void-lab-choir-heard'] = '1'` after the ending. The intro then adds a "replay" line. No mid-run saves.

## 4. Commands

| Command                                 | Synonyms          | Effect                                                             |
| --------------------------------------- | ----------------- | ------------------------------------------------------------------ |
| `look`                                  | `l`               | Describe the system; slow camera orbit                             |
| `scan <body>`                           | `examine`, `x`    | Fly to the body, fire a scan pulse, possibly reveal a fragment     |
| `go <body>`                             | `approach`, `fly` | Move within the system                                             |
| `tune <freq>` / `tune up` / `tune down` | —                 | Set or nudge tuning (±0.1); clarity updates live                   |
| `filter <band>`                         | —                 | Remove an interference band (from system 2)                        |
| `lock`                                  | —                 | Lock the current fragment when clarity ≥ 0.9                       |
| `jump <system>`                         | `warp`            | Jump to a revealed system; at the Orrery, only during a quiet beat |
| `chart` / `scope`                       | —                 | Switch the instrument tab                                          |
| `log` / `help` / `hint`                 | `?`               | Recap / command list / gradual hint for the current step           |

Chips always offer the valid next verbs and targets, including `tune up` and `tune down`, so the game can be finished on a phone without typing.

## 5. Signal puzzles

-   A fragment is a sum of 2–3 sines plus seeded noise. The scope overlays the fragment with the waveform the player's tuning produces.
-   `clarity` combines the normalised frequency error with the noise left after filters, giving a value from 0 to 1. Locking requires ≥ 0.9.
-   Difficulty steps: one frequency (Halcyon) → filter, then tune (Vesper Drift) → read the quiet beat on the beat track (Orrery) → chord of three locked fragments retuned to a 4:5:6 major-triad ratio, each within 2% (Choir).

## 6. Error handling and resilience

-   **Unknown or invalid command:** an in-world reply plus the closest suggestion. Never silent.
-   **No WebGL or context lost:** the scene panel shows a static painted fallback and says so; the game stays fully playable through the text and D3 instruments.
-   **`prefers-reduced-motion`:** camera flights become cuts; warp and bloom pulses are skipped.
-   **Quality tiers:** reduce particles and disable bloom when `navigator.deviceMemory` or `hardwareConcurrency` is low.
-   **Accessibility:** the log is an `aria-live` region, chips are real buttons, and each instrument has a text summary (for example "Clarity 64%, tuning 4.1, target nearby").

## 7. Testing

-   **Unit (vitest), the main body of tests:** parser synonyms and suggestions; `clarity` and chord maths; `step` transitions for every puzzle; a scripted golden-path run of all four systems from intro to ending; wrong-step and invalid-command replies.
-   **Component:** terminal submit, history, Tab completion and chips; scope and chart render from given state.
-   **Browser (Playwright, as with the 404 verification):** load `/lab`, play the golden path by command, take a screenshot per system, require zero console errors, and check the no-WebGL fallback.

## 8. Integration

-   Add `route('lab', './routes/lab.tsx')` before the catch-all.
-   Point the 404 easter egg's `SECRET_PATH` at `/lab`.
