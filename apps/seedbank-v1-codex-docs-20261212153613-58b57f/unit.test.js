import { test } from "node:test";
import assert from "node:assert/strict";
import { update, status } from "./src/stock.js";
test("stock bands and inclusive limits", () => {
  assert.deepEqual([0, 1, 5, 6, 999].map(status), [
    "Empty",
    "Low",
    "Low",
    "Stocked",
    "Stocked",
  ]);
  for (const n of [0, 999]) {
    const [r] = update([], null, " Mint ", "Herbs", String(n), 1);
    assert.equal(r.name, "Mint");
    assert.equal(r.count, n);
    assert.throws(() => update([r], r, "", "", "1", n ? 1 : -1));
  }
});
