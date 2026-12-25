# BotArena — a replayable duel arena for autonomous bots

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/XIAxuanzheFrancis/botarena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/XIAxuanzheFrancis/botarena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Two autonomous bot strategies bid sealed on delivery orders. Watch a duel
order by order, replay a loss move by move with the reason for every outcome,
run a round-robin leaderboard, and compare two versions of your own bot on
identical tasks. Every duel is deterministic: the same seed and the same two
bots always produce exactly the same 60-order log, fingerprinted by a short
hash shown on the Arena and Replay screens.

## How to open the app

Open **`game/index.html`** in desktop Chrome (double-click it, or
`File → Open`). That's all: the app is a single static file with inline CSS
and JavaScript, no build step, no server, and it makes **no network
requests**. Saved duels live in your browser's `localStorage`.

Deep links for screenshots / sharing a view:

- `game/index.html#arena` — live duel (pre-loaded at order 14, seed + hash visible)
- `game/index.html#replay` — replay stepped to a specific order (seed + hash visible)
- `game/index.html#leaderboard` — round-robin table (pre-computed)
- `game/index.html#compare` — version comparison (pre-computed)
- `game/index.html?seed=7&a=marge&b=sniper&step=30#arena` — a specific duel moment

Keyboard: `←` / `→` step, `Space` play/pause.

## The discipline: sealed-bid delivery orders

- A leg has exactly **30 delivery orders**. Each needs **1–5 capacity units**
  and has a **price ceiling of 8–28 points**.
- Each bot starts a leg with **24 capacity units**. Cost is **3 points per
  capacity unit**.
- On every order both bots see the order size, the price ceiling and their
  own remaining capacity. Each submits one hidden integer bid, or passes.
  Bids are sealed: a bot never sees the opponent's bid, capacity or score.
- A bid is valid only if it is **above cost**, **not above the ceiling**, the
  bot has **enough capacity left**, and it is an integer.
- The **lowest valid bid wins**; on equal bids **seat 0** wins (fixed seat
  priority). The winner spends the capacity and earns **bid − cost**.
- The same 30 orders are then played again with **seats swapped**. The higher
  combined total wins the duel; equal totals are a draw. Seat priority can
  therefore never decide a duel by itself — it only breaks ties within a leg,
  and each bot gets seat 0 for exactly one leg.

## Screens

1. **Arena / live duel** — choose bot A, bot B and a seed; play, pause, step
   forward/back, scrub the progress bar or click any order in the strip or
   log table. Both bids, the winner, capacity left, leg score and running
   total are visible, with a plain-language explanation of each outcome.
2. **Replay** — rebuild any finished duel from its seed, open a saved duel,
   or import a duel-log JSON (hash-verified). Step through every order and
   read why it was won or lost. Seed and log hash are shown at the top.
3. **Leaderboard** — round-robin of all built-in bots: every pair over a
   configurable seed set, each duel containing both seat orders. Wins, draws,
   losses, league points (3 per win, 1 per draw), average score and margin,
   plus a head-to-head points matrix.
4. **Version comparison** — run version X and version Y against the same
   three opponents on the same seeds; see the average-score difference,
   W-D-L per opponent, and every order where the result changed.
5. **Developer** — the bot interface (below), a live editor to add your own
   bot to the arena, and JSON export/import of a full duel log.

## Built-in bots

All deterministic; none uses `Math.random()`.

| Bot | Behaviour |
|---|---|
| **Sprint** | Bids `cost + 1` on everything it can carry — wins volume, thin profit. |
| **Marge** | Bids for margin (≈2.2 points/unit) and passes orders whose ceiling is too thin. |
| **Taktik** | Adapts to remaining capacity and orders left: cheap when capacity is plentiful, demanding when scarce. |
| **Taktik v2** | Taktik with firmer pricing (1.3× margin). Exists for the version-comparison screen. |
| **Zufall-fix** | Seeded pseudo-random margin, occasionally passes. Same seed → same bids. |
| **Sniper** | Ignores ordinary orders, pounces on fat ceilings at `cost + 4`, loosens late in the leg. |

Capacity is the scarce resource (24 units against ~90 units of orders), so
profit *per capacity unit* beats raw volume — Sprint's league position makes
that point all by itself.

## The bot interface

A bot is a plain JavaScript function that receives the visible state and
returns an integer bid, or `null` to pass:

```js
function myBot(state) {
  const { order, cost, capacityLeft, ordersLeft, random } = state;
  if (capacityLeft < order.size) return null;
  const margin = Math.max(1, Math.round(order.size * 1.5));
  const bid = cost + margin;
  return bid <= order.ceiling ? bid : null;
}
```

`state` fields: `order {index, size, ceiling}`, `cost`, `capacityLeft`,
`score` (this leg), `ordersLeft` (including this order), `leg`, `seat`
(0 wins ties), `seed`, `history` (own past orders this leg), and `random` —
a deterministic float in [0, 1) seeded by duel seed + leg + order + seat.
**Use `state.random`, never `Math.random()`**, or replays will diverge.
Invalid returns (non-integer, ≤ cost, > ceiling, insufficient capacity) and
thrown exceptions are treated as a pass and recorded in the log with the
reason.

### How to add a bot

- **In the app:** Developer screen → write the function body (it receives
  `state`), name it, *Add bot to arena*. It is smoke-tested, then available
  in every bot selector for the session.
- **In the source:** add an entry to `BUILTIN_BOTS` in `game/index.html`
  (`{ id, name, desc, fn }`). It automatically joins the arena, replay,
  leaderboard and comparison screens.

## Determinism design

- Orders are generated from the seed with a seeded PRNG (xmur3 string hash →
  mulberry32). Order size is uniform 1–5, ceiling uniform 8–28.
- Each bot's per-order randomness (`state.random`) is hashed from
  `(seed, leg, order index, seat)` only — never from call order, wall clock,
  or shared mutable RNG state — so replays and re-runs cannot drift.
- The duel log hash is a cyrb53 fingerprint (12 hex chars) of the canonical
  JSON of seed, bot ids, orders, all 60 events and totals. Export → import
  re-verifies it; a modified log is rejected.

## Repository layout

```
game/index.html   the whole app (engine + UI, single file, offline)
main.ts           Node 22 entrypoint: writes game/, screenshots/, dossier.json to /output
tests/            engine self-checks (node tests/engine.test.mjs)
screenshots/      entry screenshots (see SCREENSHOTS.md)
README.md         this file
LICENSE           MIT
```

`main.ts` uses the make.fun kit's vendored `vendor/makefun-game.ts`
`buildDossier()` when that file is present, and otherwise writes a metadata
`dossier.json` with a warning. For local testing:
`MAKEFUN_OUTPUT_DIR=/tmp/botarena-out node main.ts`.

## Self-checks

`node tests/engine.test.mjs` extracts the pure engine from `game/index.html`
and verifies determinism, order bounds, bid validity, settlement
(profit = bid − cost, totals, capacity caps), tie priority, invalid-bid and
throwing-bot handling, seat swapping, and leaderboard/comparison accounting.
See `NOTES.md` for the latest run.
