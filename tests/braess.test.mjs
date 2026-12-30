import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// The script is a plain browser file; load it as CommonJS.
const module = { exports: {} };
vm.runInNewContext(readFileSync(new URL("../assets/js/braess.js", import.meta.url), "utf8"), { module });
const B = module.exports;

test("Braess: 80 minutes with the shortcut, 65 without, 64.6875 at the group optimum (4,000 drivers)", () => {
  assert.equal(B.averageTime(B.equilibrium(4000, true)), 80);
  assert.equal(B.averageTime(B.equilibrium(4000, false)), 65);
  assert.equal(B.averageTime(B.optimum(4000, true)), 64.6875);
});

test("Braess: every split carries every driver and no optimum is worse than equilibrium", () => {
  for (let n = 500; n <= 8000; n += 100) for (const open of [true, false]) {
    const e = B.equilibrium(n, open), o = B.optimum(n, open);
    for (const f of [e, o]) { assert.equal(f.top + f.bottom + f.middle, n); assert.ok(Math.min(f.top, f.bottom, f.middle) >= 0); }
    assert.ok(B.averageTime(o) <= B.averageTime(e) + 1e-9, `n=${n} open=${open}`);
  }
});
