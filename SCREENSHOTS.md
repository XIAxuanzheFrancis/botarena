# Screenshots

The brief asks for 3–4 screenshots:

1. `01-live-duel.png` — live duel in progress (seed + log hash readable)
2. `02-replay.png` — replay stepped to a specific order (seed + log hash readable)
3. `03-leaderboard.png` — leaderboard
4. `04-version-comparison.png` — version comparison

Capture them in desktop Chrome at ~1400×1050 from these deep links
(the app pre-loads each screen in a screenshot-ready state):

- `game/index.html#arena`
- `game/index.html#replay`
- `game/index.html#leaderboard`
- `game/index.html#compare`

Status at last build: **not yet captured** — the build environment's
headless Chrome refused to start, so these must be taken in a desktop
Chrome before submitting. `main.ts` copies any PNG/JPG/WebP found here
into `/output/screenshots/` and warns while fewer than 3 exist.
