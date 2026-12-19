# The Corridor

## External contracts

- **Licensed audio stays out of Git:** `assets/audio/score/`, `assets/audio/room/`, and `assets/audio/foley.mp3` were
  created with ElevenLabs, whose terms forbid sharing them as files. Never commit them or include them in public
  archives. Public builds work without them; production deploys to `corridorfight.com` require all 20 local audio files
  (backed up in Google Drive).
- **Unproxied DNS and `www` redirect:** `corridorfight.com` stays on Cloudflare as **DNS only** (unproxied), with a
  Cloudflare Redirect Rule sending `www.corridorfight.com` to `corridorfight.com`. Railway sends long `s-maxage`
  headers, so proxying through Cloudflare would cache stale files for up to a year. Because DNS is unproxied,
  `index.html` loads Cloudflare Web Analytics directly on `corridorfight.com` and skips European time zones.
- **Third-party notices:** Code and art are MIT; `THIRD_PARTY.md` tracks the ElevenLabs audio notice, CC0
  `assets/audio/voices.mp3`, and SIL OFL Barlow Condensed font. Keep it accurate when bundled assets or fonts change.

## Operational hazards

- **Never run `git clean -x`:** The licensed audio files (`assets/audio/score/`, `assets/audio/room/`,
  `assets/audio/foley.mp3`) and cached Nano Banana 3 strips (`art/raw/`) are gitignored; Git cannot restore them.
- **Paid art generation uses the macOS Keychain key:** `mise run art` (`art/build.ts`) and `art/sheets.ts` call the paid
  Gemini API with `GEMINI_API_KEY` from the macOS Keychain (`art/nb3.ts`). Ask before spending past an agreed budget,
  and never log or print the key.
- **Parallel `art/build.ts` runs clobber `assets/fighters/index.json`:** Concurrent runs race when writing
  `index.json`. After any parallel batch, rerun each fighter one at a time (cached in `art/raw/`, zero API cost) to
  repack.
- **Nano Banana 3 masked-edit quirk:** Masked edits require an opaque base image (white in the mask is repainted).
  Reading a shared template while it is still being written fails with HTTP 400 `"Unable to process input image"`; if a
  400 appears, rerun that strip alone.
- **Upload WebGL art via `ImageBitmap`, never `<img>`:** Chrome synchronously re-decodes `<img>` inside `texImage2D`
  (40–80 ms stall per fighter sheet mid-fight). Because `ImageBitmap` ignores WebGL's unpack premultiply flag,
  premultiply in `createImageBitmap`.
