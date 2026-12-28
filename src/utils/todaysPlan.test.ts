import test from "node:test";
import assert from "node:assert";
import { readSessions, todaysPlan } from "./todaysPlan.ts";

const item = (lessonId: string, minutes: number, part = 1, ofParts = 1) => ({ lessonId, title: `Lesson ${lessonId}`, minutes, part, ofParts });
const casual = [
  { day: 1, minutes: 8, items: [item("a", 8)] },
  { day: 2, minutes: 12, items: [item("b", 12)] },
  { day: 3, minutes: 10, items: [item("c", 10)] },
];
const intense = [
  { day: 1, minutes: 50, items: [item("a", 20), item("b", 15), item("c", 15)] },
  { day: 2, minutes: 30, items: [item("d", 30)] },
];
const lesson = (lessonId: string, extras: { durationMin: number }[]) =>
  ({ lessonId, furtherWatching: extras.map((e, i) => ({ title: `Extra ${i + 1}`, channel: "Chan", videoId: `v${i}`, ...e })) }) as any;

test("a new learner starts on day 1 with the whole day to do", () => {
  const p = todaysPlan(casual, new Set())!;
  assert.strictEqual(p.dayNumber, 1);
  assert.strictEqual(p.totalDays, 3);
  assert.strictEqual(p.daysAfter, 2);
  assert.strictEqual(p.minutes, 8);
  assert.deepStrictEqual(p.todo.map((i) => i.lessonId), ["a"]);
});

test("passing a lesson moves the plan to the next day", () => {
  const p = todaysPlan(casual, new Set(["a"]))!;
  assert.strictEqual(p.dayNumber, 2);
  assert.strictEqual(p.daysAfter, 1);
});

test("a day with some lessons passed shows what is done and what is left", () => {
  const p = todaysPlan(intense, new Set(["a"]))!;
  assert.strictEqual(p.dayNumber, 1);
  assert.deepStrictEqual(p.done.map((i) => i.lessonId), ["a"]);
  assert.deepStrictEqual(p.todo.map((i) => i.lessonId), ["b", "c"]);
  assert.strictEqual(p.minutes, 30);
});

test("casual and intense learners get different plans from their own sessions", () => {
  const c = todaysPlan(casual, new Set())!;
  const i = todaysPlan(intense, new Set())!;
  assert.strictEqual(c.todo.length, 1);
  assert.strictEqual(i.todo.length, 3);
});

test("finished plan, no plan, and broken data all give null", () => {
  assert.strictEqual(todaysPlan(casual, new Set(["a", "b", "c"])), null);
  assert.strictEqual(todaysPlan(undefined, new Set()), null);
  assert.strictEqual(todaysPlan("nope", new Set()), null);
  assert.strictEqual(todaysPlan([{ day: 1, items: [{ lessonId: 5 }] }], new Set()), null);
});

test("odd days are ignored, good ones kept", () => {
  assert.strictEqual(readSessions([null, { day: 1, items: [] }, casual[0]]).length, 1);
});

test("a long lesson split over days stays on its first day until it is passed", () => {
  const split = [
    { day: 1, minutes: 11, items: [item("x", 11, 1, 3)] },
    { day: 2, minutes: 11, items: [item("x", 11, 2, 3)] },
    { day: 3, minutes: 11, items: [item("x", 11, 3, 3)] },
  ];
  assert.strictEqual(todaysPlan(split, new Set())!.dayNumber, 1);
  assert.strictEqual(todaysPlan(split, new Set(["x"])), null);
});

test("bonus videos only for the intense plan, only what fits the daily budget", () => {
  const lessons = [lesson("d", [{ durationMin: 25 }, { durationMin: 10 }, { durationMin: 5 }])];
  const onDay2 = new Set(["a", "b", "c"]);
  const p = todaysPlan(intense, onDay2, lessons, "intense", 120)!;
  assert.strictEqual(p.dayNumber, 2);
  assert.deepStrictEqual(p.bonus.map((b) => b.durationMin), [25, 10]); // at most two
  assert.strictEqual(todaysPlan(intense, onDay2, lessons, "focused", 45)!.bonus.length, 0);
  assert.strictEqual(todaysPlan(intense, onDay2, lessons, "intense", 40)!.bonus.length, 1); // 10 min room: only the 10-min video fits
  assert.strictEqual(todaysPlan(intense, onDay2, lessons, "intense", 30)!.bonus.length, 0);
});