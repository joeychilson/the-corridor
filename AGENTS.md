# The Corridor

## Invariants
- The fight sim is deterministic at 120 Hz; replays are input logs. Past its seed, nothing in `src/fight.ts` may read time, randomness or the DOM.
- `Run.fork` deep-copies through `structuredClone`, so compare bosses by `name`, never by object identity.
- Gore (`src/gore.ts`) is visual only and keeps its own RNG; it must never feed back into the sim.
- Textures are premultiplied (blend `ONE, ONE_MINUS_SRC_ALPHA`).
- `Tween` writes in-between positions into the run while a frame draws, then restores them. Rendering must never change the sim.

## Landmines
- Upload art to WebGL as an `ImageBitmap`, never an `<img>`: Chrome decodes an `<img>` again inside `texImage2D`, stalling 40-80 ms per fighter sheet mid-fight. Bitmaps ignore the unpack premultiply flag, so premultiply in `createImageBitmap`.
- `art/build.ts` runs in parallel clobber `assets/fighters/index.json`. After a parallel batch, rerun each build one at a time (cached runs cost nothing) to repack.
- Nano Banana 3 masked edits need an opaque base image; white in the mask is repainted. A base image read while still being written fails with HTTP 400 "Unable to process input image"; `art/build.ts` writes each shared template once before its strips run. If a 400 still appears, rerun that strip alone.
- The music and effects (`assets/audio/score`, `room`, `foley.mp3`) are gitignored, because ElevenLabs' terms forbid sharing them as files. Git can't restore them: never run `git clean -x` here. The backup is in Google Drive.
- The Gemini key lives in the macOS keychain (service `GEMINI_API_KEY`); `art/nb3.ts` reads it. Ask before spending past an agreed budget.
- DNS stays on Cloudflare, where a Redirect Rule sends www.corridorfight.com to corridorfight.com. The corridorfight.com
  record is DNS only: proxied, Cloudflare would keep old files for a year, because Railway sends `s-maxage`.

## Settled taste
- Endless by design (the Oldboy loop): no final boss, no leaderboard.
- One image model (Nano Banana 3) for every painted asset, for a consistent style.
- The cast and bosses are Korean, never generic fighting-game types.
- Blood is on by default; the pause panel toggles it.
- Every fifth wave belongs to a boss; each boss has one signature rule taught by its intro cue.
- Blind mashing must never outlast reading cues. A dash that slips nothing winds the hero, so dashing cannot be spammed; a thin bar at his feet shows the recovery, never a HUD bar.

## Verify
- `mise run verify`: tests and build.
- `mise run balance`: bot profiles over seeded runs. `read cues` models human reaction time; the instant bots are upper bounds.
- `mise run bench`: headless frame time and texture memory. Needs `CHROMIUM` set to a Chromium binary (Playwright's cache works).
