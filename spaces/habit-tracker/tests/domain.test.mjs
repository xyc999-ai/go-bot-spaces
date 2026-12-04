import { test } from "node:test";
import assert from "node:assert/strict";
import { isDue, streak, weekRate, toggle, completion } from "../src/domain.mjs";
const habit = {
  start: "2026-11-27",
  days: [1, 2, 3, 4, 5],
  checks: { "2026-11-27": true, "2026-11-30": true, "2026-12-01": true },
};
test("streaks skip rest days and allow the current day to be incomplete", () => {
  assert.equal(streak(habit, "2026-12-01"), 3);
  assert.equal(streak(habit, "2026-12-02"), 3);
  assert.equal(streak(habit, "2026-12-03"), 0);
  assert.equal(isDue(habit, "2026-11-28"), false);
  assert.equal(isDue(habit, "2026-11-26"), false);
});
test("weekly rates use only scheduled occurrences after the start date", () => {
  assert.deepEqual(weekRate([habit], "2026-12-01"), {
    done: 3,
    total: 3,
    rate: 100,
  });
  assert.equal(completion([habit], "2026-11-28").total, 0);
});
test("backfill and undo retain other records; future and rest-day check-ins are ignored", () => {
  const added = toggle(habit, "2026-11-30");
  assert.equal(added.checks["2026-11-30"], undefined);
  assert.equal(added.checks["2026-12-01"], true);
  assert.equal(toggle(added, "2026-11-30").checks["2026-11-30"], true);
  assert.strictEqual(toggle(habit, "2026-11-28"), habit);
  assert.strictEqual(
    toggle({ ...habit, days: [0, 1, 2, 3, 4, 5, 6] }, "2099-12-01").checks,
    habit.checks,
  );
});
