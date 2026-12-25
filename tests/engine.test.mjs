// BotArena engine self-checks. Run: node tests/engine.test.mjs
// Extracts the pure engine from game/index.html (between ENGINE markers)
// and verifies determinism, settlement, tie priority, invalid bids,
// seat swapping, leaderboard and comparison accounting.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import assert from "node:assert/strict";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", "game", "index.html"), "utf8");

// No external resources: the app must run offline from its own files.
assert.ok(!/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, "")), "index.html must not reference network URLs");
assert.ok(!/<script[^>]+src=|<link[^>]+href=/.test(html), "no external script/style tags");

const start = html.indexOf("/*ENGINE START*/");
const end = html.indexOf("/*ENGINE END*/");
assert.ok(start >= 0 && end > start, "engine markers present");
const engineSrc = html.slice(start, end);
const engine = new Function(
  engineSrc +
    "\nreturn { ORDERS_PER_LEG, START_CAPACITY, COST_PER_UNIT, generateOrders, validateBid," +
    " BUILTIN_BOTS, runDuel, duelHash, runLeaderboard, runComparison };"
)();
const { BUILTIN_BOTS, runDuel, duelHash } = engine;
const byId = Object.fromEntries(BUILTIN_BOTS.map((b) => [b.id, b]));
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// --- order generation bounds ---
for (const seed of ["42", "7", "hello", "2026-12-28"]) {
  const orders = engine.generateOrders(seed);
  ok(orders.length === 30, "exactly 30 orders");
  for (const o of orders) {
    ok(o.size >= 1 && o.size <= 5, "size 1..5");
    ok(o.ceiling >= 8 && o.ceiling <= 28, "ceiling 8..28");
  }
  assert.deepEqual(engine.generateOrders(seed), orders); checks++; // same seed, same orders
}
ok(JSON.stringify(engine.generateOrders("42")) !== JSON.stringify(engine.generateOrders("43")), "different seeds differ");

// --- at least four deterministic built-in bots, incl. the named four ---
for (const id of ["sprint", "marge", "taktik", "zufall-fix"]) ok(byId[id], "built-in bot " + id);

// --- determinism: same seed + bots => identical log and hash ---
for (const [a, b] of [["taktik", "sprint"], ["zufall-fix", "zufall-fix"], ["marge", "sniper"], ["taktik", "taktik-v2"]]) {
  const d1 = runDuel(byId[a], byId[b], "42");
  const d2 = runDuel(byId[a], byId[b], "42");
  assert.deepEqual(d1, d2); checks++;
  ok(d1.hash === d2.hash && d1.hash.length === 12, "stable 12-char hash");
  ok(duelHash(JSON.parse(JSON.stringify(d1))) === d1.hash, "hash survives JSON round-trip (export/import)");
  ok(d1.events.length === 60, "60 events (30 orders x 2 legs)");
}

// --- settlement invariants over many duels ---
for (let seed = 0; seed < 60; seed++) {
  for (const a of BUILTIN_BOTS) {
    for (const b of BUILTIN_BOTS) {
      const d = runDuel(a, b, String(seed));
      let sumA = 0, sumB = 0;
      const capUsed = { 1: { A: 0, B: 0 }, 2: { A: 0, B: 0 } };
      for (const e of d.events) {
        ok(e.cost === 3 * e.size, "cost = 3 per unit");
        for (const side of ["A", "B"]) {
          const bid = e.bids[side];
          if (bid.valid) ok(bid.bid > e.cost && bid.bid <= e.ceiling && Number.isInteger(bid.bid), "valid bid bounds");
          ok(bid.capacityAfter >= 0 && bid.capacityAfter <= 24, "capacity within 0..24");
        }
        if (e.winnerSide) {
          const w = e.bids[e.winnerSide];
          ok(w.valid, "winner bid valid");
          ok(e.profit === w.bid - e.cost && e.profit >= 1, "profit = bid - cost");
          const loser = e.bids[e.winnerSide === "A" ? "B" : "A"];
          if (loser.valid) ok(w.bid <= loser.bid, "winner is lowest valid bid");
          if (loser.valid && w.bid === loser.bid) ok(e.winnerSeat === 0, "tie goes to seat 0");
          capUsed[e.leg][e.winnerSide] += e.size;
          if (e.winnerSide === "A") sumA += e.profit; else sumB += e.profit;
        } else {
          ok(!e.bids.A.valid && !e.bids.B.valid, "unfilled only when no valid bid");
          ok(e.profit === 0, "unfilled profit 0");
        }
      }
      ok(sumA === d.totals.A && sumB === d.totals.B, "totals = sum of profits");
      ok(capUsed[1].A <= 24 && capUsed[1].B <= 24 && capUsed[2].A <= 24 && capUsed[2].B <= 24, "capacity never overspent");
      ok(d.winner === (d.totals.A > d.totals.B ? "A" : d.totals.B > d.totals.A ? "B" : "draw"), "winner = higher total");
      // Leg 2 is the identical order sequence with seats swapped.
      for (let i = 0; i < 30; i++) {
        const e1 = d.events[i], e2 = d.events[i + 30];
        ok(e1.size === e2.size && e1.ceiling === e2.ceiling, "same orders in leg 2");
        ok(e1.bids.A.seat === 0 && e1.bids.B.seat === 1 && e2.bids.A.seat === 1 && e2.bids.B.seat === 0, "seats swapped in leg 2");
      }
    }
  }
}

// --- tie priority + invalid bids, with rigged bots ---
const always = (bid) => ({ id: "rigged-" + bid, name: "Rigged", desc: "", fn: () => bid });
const passer = { id: "passer", name: "Passer", desc: "", fn: () => null };
{
  // Both bid cost+1 every time (via state): seat 0 must win every filled order.
  const low = { id: "low", name: "Low", desc: "", fn: (s) => (s.cost + 1 <= s.order.ceiling && s.capacityLeft >= s.order.size ? s.cost + 1 : null) };
  const d = runDuel(low, { ...low, id: "low2" }, "99");
  for (const e of d.events)
    if (e.bids.A.valid && e.bids.B.valid && e.bids.A.bid === e.bids.B.bid)
      ok(e.winnerSeat === 0, "equal valid bids -> seat 0 wins");
  // Over-ceiling / at-cost / fractional bids are invalid and lose to a pass.
  for (const bad of [999, 0, 3.5, "12"]) {
    const d2 = runDuel(always(bad), passer, "5");
    ok(d2.totals.A === 0 && d2.totals.B === 0, "invalid bid " + JSON.stringify(bad) + " never scores");
    ok(d2.events.every((e) => e.winnerSide === null), "invalid vs pass = unfilled");
  }
  // A bot that throws is treated as passing, duel still completes.
  const thrower = { id: "thrower", name: "Thrower", desc: "", fn: () => { throw new Error("boom"); } };
  const d3 = runDuel(thrower, byId.sprint, "5");
  ok(d3.events.length === 60 && d3.totals.A === 0, "throwing bot passes safely");
  // Capacity: a bot can never win more than 24 units in a leg.
  const d4 = runDuel(byId.sprint, passer, "123");
  for (const leg of [1, 2]) {
    const used = d4.events.filter((e) => e.leg === leg && e.winnerSide === "A").reduce((n, e) => n + e.size, 0);
    ok(used <= 24, "leg capacity cap respected");
  }
}

// --- leaderboard accounting ---
{
  const { rows, matrix } = engine.runLeaderboard(BUILTIN_BOTS, 1000, 12);
  ok(rows.length === BUILTIN_BOTS.length, "leaderboard lists every bot");
  for (const r of rows) {
    ok(r.played === (BUILTIN_BOTS.length - 1) * 12, "each pair plays every seed");
    ok(r.w + r.d + r.l === r.played, "W+D+L = played");
    ok(r.pts === 3 * r.w + r.d, "league points 3/1/0");
  }
  for (let i = 1; i < rows.length; i++) ok(rows[i - 1].pts >= rows[i].pts, "sorted by league points");
  for (const a of BUILTIN_BOTS) for (const b of BUILTIN_BOTS)
    if (a.id !== b.id) ok(typeof matrix[a.id][b.id] === "number", "matrix complete");
  console.log("Leaderboard (seeds 1000-1011):");
  for (const r of rows)
    console.log("  " + r.bot.name.padEnd(11) + " pts " + String(r.pts).padStart(3) +
      "  W-D-L " + r.w + "-" + r.d + "-" + r.l + "  avg " + (r.scoreFor / r.played).toFixed(1));
}

// --- version comparison accounting ---
{
  const opponents = [byId.sprint, byId.marge, byId.sniper];
  const cmp = engine.runComparison(byId.taktik, byId["taktik-v2"], opponents, 2000, 20);
  ok(cmp.perOpponent.length === 3, "same three opponents");
  ok(cmp.duels === 60, "20 seeds x 3 opponents per version");
  ok(cmp.changed.length > 0, "v1 vs v2 actually changes some orders");
  ok(Math.abs(cmp.yAvg - cmp.xAvg) > 0.01, "versions score differently");
  console.log("Compare Taktik vs Taktik v2 (seeds 2000-2019): avg " +
    cmp.xAvg.toFixed(1) + " -> " + cmp.yAvg.toFixed(1) + ", " + cmp.changed.length + " orders changed");
  // Identical versions change nothing.
  const same = engine.runComparison(byId.taktik, byId.taktik, opponents, 2000, 5);
  ok(same.changed.length === 0 && same.xAvg === same.yAvg, "identical versions: zero diff");
}

// --- sample duel for the record ---
const sample = runDuel(byId.taktik, byId.sprint, "42");
console.log("Sample duel seed 42, Taktik vs Sprint: " + sample.totals.A + "-" + sample.totals.B +
  ", winner " + sample.winner + ", hash " + sample.hash);
console.log("ALL CHECKS PASSED (" + checks + " assertions)");
