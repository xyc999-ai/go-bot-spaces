import { test } from "node:test";
import assert from "node:assert/strict";
import { amountToCents, monthly, breakdown } from "../src/domain.mjs";
test("decimal money is parsed into integer cents without rounding user input", () => {
  assert.equal(amountToCents("0.29"), 29);
  assert.equal(amountToCents("1024.9"), 102490);
  for (const value of ["0", "-1", "1.001", "1e2", "", "NaN", "1000000000"])
    assert.equal(amountToCents(value), null);
});
test("monthly totals and category reports exclude other months and other entry types", () => {
  const rows = [
    { date: "2026-12-01", cents: 1001, kind: "expense", category: "food" },
    { date: "2026-12-02", cents: 999, kind: "expense", category: "food" },
    { date: "2026-12-02", cents: 10000, kind: "income", category: "salary" },
    { date: "2026-11-30", cents: 5000, kind: "expense", category: "food" },
  ];
  const result = monthly(rows, "2026-12");
  assert.equal(result.income, 10000);
  assert.equal(result.expense, 2000);
  assert.equal(result.rows.length, 3);
  assert.equal(breakdown(result.rows)[0].cents, 2000);
  assert.equal(breakdown(result.rows, "income")[0].id, "salary");
});
