import test from "node:test";
import assert from "node:assert";
import { levelInfo, XP_PER_LEVEL } from "./level.ts";

// The same table is in the backend (test/level.test.js). If one changes, change both.
const LEVEL_TABLE: [number, number, number, number, number][] = [
  // xp, level, xpIntoLevel, nextLevelAt, percent
  [0, 1, 0, 500, 0],
  [1, 1, 1, 500, 0],
  [250, 1, 250, 500, 50],
  [499, 1, 499, 500, 100],
  [500, 2, 0, 1000, 0],
  [620, 2, 120, 1000, 24],
  [999, 2, 499, 1000, 100],
  [1000, 3, 0, 1500, 0],
  [2750, 6, 250, 3000, 50],
];

test("one level for every 500 XP, same table as the server", () => {
  assert.strictEqual(XP_PER_LEVEL, 500);
  for (const [xp, level, into, next, percent] of LEVEL_TABLE) {
    const got = levelInfo(xp);
    assert.deepStrictEqual([got.level, got.xpIntoLevel, got.nextLevelAt, got.percent], [level, into, next, percent], `xp ${xp}`);
    assert.strictEqual(got.xpToNext, 500 - into);
  }
});

test("bad XP values count as 0", () => {
  for (const bad of [undefined, null, NaN, -40, "lots", Infinity]) assert.strictEqual(levelInfo(bad).level, 1);
  assert.strictEqual(levelInfo(620.9).xpIntoLevel, 120);
});

test("the bar always matches the level", () => {
  for (let xp = 0; xp <= 3000; xp += 7) {
    const g = levelInfo(xp);
    assert.ok(g.percent >= 0 && g.percent <= 100);
    assert.strictEqual((g.level - 1) * 500 + g.xpIntoLevel, xp);
  }
});