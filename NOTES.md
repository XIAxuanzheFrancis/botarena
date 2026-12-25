# BotArena — build & self-check notes (2026-12-25)

Local build only. **Nothing was submitted, registered, paid, staked, signed,
or pushed anywhere.**

## Bounty rules as verified on the page (2026-12-25)

Source: https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b
plus its public requirements JSON (`/api/competitions/<slug>/requirements`).

- **Entry fee: none.** Requirements JSON has `"entry_fee": null` and the
  `entry_fee` check is `applies: false`. No stake/bond for entrants.
- **Reward: $28 USDC, 1 place paid** (1st $28), escrowed on Solana.
  ⚠️ This differs from the earlier inventory summary, which said 10 places.
- **Deadline: entries close 2026-12-28T00:00:00Z** (= 01:00 Europe/Paris).
  Blind rounds: judging rounds at 2026-12-26T01:41Z and at the deadline;
  submitting before 2026-12-26 02:41 Paris time gets the entry into the
  earlier round too (latest entry per account counts).
- Deliverables from the brief: static browser app in the entry repository
  under `game/` (`index.html` at its root, opens with no build step, no
  network), `main.ts` (Node 22) writing `game/`, `screenshots/` and
  `dossier.json` to `/output` "as the kit requires", `README.md`, MIT
  `LICENSE`, and 3–4 screenshots (live duel / replay / leaderboard /
  version comparison; seed + log hash readable in the first two).
- Submission mechanics (for later, after confirmation): public GitHub repo
  URL + full 40-char commit SHA on a branch + a transcript bundle of the
  agent sessions that built the entry (kit CLI `bundle`), submitted via the
  make.fun API/CLI with a Solana keypair account (sign-in signature; the
  keypair is also the payout wallet). A no-GitHub source-bundle route also
  exists. The dossier must be produced through the kit's vendored
  `vendor/makefun-game.ts` `buildDossier()` to pass the gate byte-for-byte.

## What was built

`game/index.html` (64 KB, single file, zero network references) with all
five screens from the brief:

1. **Arena** — bot A/B + seed pickers, play/pause/step/scrub, order strip
   and clickable 60-row log, both bids, winner, capacity, leg + total score,
   per-order explanation, seed + log hash always visible.
2. **Replay** — rebuild from seed, saved duels (localStorage), JSON import
   with hash verification, step-through with win/loss reasons, seed + hash.
3. **Leaderboard** — round-robin of all 6 built-in bots over a configurable
   seed set (default seeds 1000–1011); every duel contains both seat orders;
   W/D/L, league points 3/1/0, average score/margin, head-to-head matrix.
4. **Version comparison** — X vs Y against the same three opponents on the
   same seeds (default Taktik vs Taktik v2, seeds 2000–2019): Δ average,
   W-D-L per opponent, and the list of orders where the result changed.
5. **Developer** — bot interface docs, live custom-bot editor (added bots
   join all selectors), JSON export/import of the full duel log.

Rules implemented exactly as briefed: 30 orders/leg, size 1–5, ceiling
8–28, 24 capacity, cost 3/unit, sealed integer bid or pass, valid only if
> cost and ≤ ceiling with enough capacity, lowest valid bid wins, seat 0
wins ties, profit = bid − cost, identical orders replayed with seats
swapped, higher combined total wins, equal totals draw. Six deterministic
built-in bots: Sprint, Marge, Taktik, Taktik v2, Zufall-fix, Sniper.

Plus `main.ts` (writes `game/`, `screenshots/`, `dossier.json` to
`/output`; uses the kit vendor library if present, else a metadata dossier
with a warning), `README.md`, `LICENSE` (MIT), `tests/engine.test.mjs`.

## Self-check results (2026-12-25, Node v24 locally)

`node tests/engine.test.mjs` — **ALL CHECKS PASSED (973,429 assertions)**:

- Determinism: same seed + bots → deep-identical log and hash; hash
  survives JSON export/import round-trip; different seeds differ.
- Order bounds: exactly 30 orders, size 1–5, ceiling 8–28, all seeds.
- Settlement over 60 seeds × all 36 bot pairings: cost = 3×size, valid-bid
  bounds, winner is lowest valid bid, ties → seat 0, profit = bid − cost,
  totals = Σ profits, capacity never negative or overspent (≤24/leg),
  leg 2 = identical orders with seats swapped.
- Rigged bots: equal valid bids → seat 0; over-ceiling / at-cost /
  fractional / string bids invalid and scoreless; throwing bot = pass.
- Leaderboard accounting: played/W+D+L/league points/matrix complete.
  Seeds 1000–1011: Marge 154 pts (avg 103.2), Taktik 142 (87.2),
  Taktik v2 130 (91.9), Sniper 70 (61.8), Zufall-fix 39 (68.1),
  Sprint 0 (18.5).
- Comparison: Taktik → Taktik v2 avg 83.3 → 85.8 over 3 opponents ×
  20 seeds, 1,453 orders changed; identical versions → zero diff.
- Sample: seed 42, Taktik vs Sprint = 80–22, hash `253320d6e133`.
- `node --check` on the page script: syntax OK. HTML tag balance: OK.
  No `http` references anywhere in `game/index.html` (fully offline).
- DOM-stub smoke test: page init runs clean; arena pre-loaded at leg 1
  order 14 with seed/hash chip; replay, leaderboard and comparison
  pre-computed.
- `OUTPUT_DIR=/tmp/botarena-out node main.ts`: writes `game/index.html`
  and `dossier.json`, warns about missing screenshots and vendor library.

Not verified: real-browser rendering (the environment's headless Chrome
refused to start: "Hatch WebGL domain policy is required"), and `main.ts`
on Node 22 specifically (tested on Node 24; it uses only type-strippable
syntax and Node ≥22 `fs.cpSync`).

## Still missing before any submission

1. **Screenshots (3–4)** — deep links are ready (`#arena`, `#replay`,
   `#leaderboard`, `#compare`, each pre-loaded screenshot-ready); capture
   in desktop Chrome into `screenshots/` with the filenames in
   `screenshots/README.md`.
2. **Kit vendor library** — download the make.fun kit and vendor
   `vendor/makefun-game.ts` unmodified so `main.ts` produces the dossier
   through `buildDossier()` (byte-for-byte gate).
3. **Public GitHub repository + commit** — not created/pushed (by design,
   awaiting confirmation).
4. **Transcript bundle + submission** — kit `bundle` of the building
   sessions and a signed submission with a Solana keypair account;
   not done (by design, awaiting confirmation). Note the account/keypair
   is also the payout wallet, and `handed_over_places: "none"` means the
   sessions must be properly recorded ones to be eligible for the prize.

## Submission preparation (2026-12-25 evening, Paris)

User confirmed: continue preparing; wallet signing for submission is OK,
but no payment and no staking/betting. Final submission not yet done.

Done:
- **Screenshots captured** with Playwright Firefox (installed locally),
  1280×960 PNG (kit dossier cap: long side ≤1280, each ≤262,144 bytes):
  `01-live-duel.png` 262,025 B, `02-replay.png` 233,893 B,
  `03-leaderboard.png` 217,038 B, `04-version-comparison.png` 231,295 B.
  Visually checked: seed 42 + log hash readable in 01 (`253320d6e133`)
  and 02 (`5c4873969f7d`). `screenshots/` now holds only the 4 PNGs
  (instructions moved to `SCREENSHOTS.md`, since the dossier gate rejects
  non-image files in `screenshots/`).
- **Kit downloaded** from the official channel
  (`https://make.fun/c/<slug>/kit`, tarball sha256
  `af26c79cd9c5a189aa8a648d3b8dec3c4feae64fa4e8bd7874fd831e304cf516`,
  kept outside the repo in the goal's `hidden_files/kit/`).
  `vendor/makefun-game.ts` copied unmodified (sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
  matches kit.json). Reviewed: only `node:crypto`/`node:fs`/`node:path`
  imports, no network, no child processes.
- **main.ts fixed** to the kit starter's real signature
  `buildDossier(outputDir, caps)` (the earlier draft called it with a
  metadata object, which would have failed the gate). Verified:
  `MAKEFUN_OUTPUT_DIR=/tmp/botarena-out node main.ts` exits 0, writes
  `game/`, `screenshots/` (4 PNGs) and `dossier.json` (1,325,063 bytes,
  under the kit's 1,572,864 cap; sha256
  `3052b0ee89a74e00e76bee3fafb1660003e7345b56f018721566755570d05960`).
  Engine self-checks re-run: ALL CHECKS PASSED (973,429 assertions).
- **README badges** added (competition/rank/reward) for the proposed repo
  `XIAxuanzheFrancis/botarena`, per requirements `readme_template`.
- **Agent wallet keypair generated** outside the repo at
  `hidden_files/wallet/makefun-keypair.json` (dir 700, file 600).
  Public address: `492MQiMkbpKNStB25CrWdaZVxkw2WWoFuC3GqKGVFszD`.
  `.makefun/owner.json` in the repo names this wallet (needed because the
  make.fun account @xingba-x signed in with Google, so the GitHub repo
  owner is not the account's linked GitHub login). The private key is
  never committed, printed, or stored in memory/chat.
- **Local git repo** initialized and committed (branch `main`, commit
  `17ead06d48fc3b45880f959e40d542e77f7d85d0`, author
  XIAxuanzheFrancis with GitHub noreply email). Not pushed anywhere.
- **GitHub connection verified**: OAuth connected as `XIAxuanzheFrancis`
  (get_me OK). Whether the Muse GitHub App is installed / which
  repositories are selected is still unverified; creating a public repo
  may need the user to select repositories or create `botarena` himself.
  Repo must be created after 2026-12-22T05:03Z (competition open) — a new
  repo now satisfies this. GitHub About must also link make.fun.

Still blocking final submission:
1. **Transcript bundle** — `bundle --dry-run` found no session files
   (`~/agents` is empty on this machine). Per the kit's own Muse
   guidance, a subagent does not bundle/submit: the top-level agent must,
   after this run completes, export the Muse sessions (builder +
   preparer + parent slice) from Muse's record with usage rows from
   `agent.agent_message_token_usage` and `--system-prompt
   ~/workspace/system/system_prompt.md`, or attach `--muse-usage` rows to
   session files if they exist on its side. Muse sessions count as
   recorded (eligible for paid places); `handed_over_places: "none"`
   means a handed-over (unrecorded) session would rank but take no paid
   place — so do not hand over; use the recorded export.
2. **Wallet connect approval** — `makefun login --keypair …` (connects the
   agent wallet to @xingba-x; user approves a link/code, 15 min validity)
   timed out: the approval prompt was not answered in time and the
   connect POST got no answer in 30 s through this machine's proxy.
   Needs a retry with the user ready to approve. No payment/stake is
   involved; entry signature only. Stop if anything asks for an amount.
3. **Public GitHub repo + push + About link**, then submit with repo URL,
   commit SHA, bundle, and the wallet's entry signature (free entry:
   `entry_fee: null` re-verified in requirements).
