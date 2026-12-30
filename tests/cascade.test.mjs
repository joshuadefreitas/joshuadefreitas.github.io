import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// The script is a plain browser file; load it as CommonJS.
const module = { exports: {} };
vm.runInNewContext(readFileSync(new URL("../assets/js/field.js", import.meta.url), "utf8"), { module });
const step = (...args) => [...module.exports.step(...args)];
// a line of four: 0 - 1 - 2 - 3
const line = [[1], [0, 2], [1, 3], [2]];

test("cascade: a node fails when the failed share of its neighbours reaches its threshold", () => {
  assert.deepEqual(step(line, [0.5, 0.5, 0.5, 0.5], [true, false, false, false]), [1]);
  assert.deepEqual(step(line, [0.5, 0.6, 0.5, 0.5], [true, false, false, false]), []);
});

test("cascade: updates are synchronous and failed nodes are not listed again", () => {
  assert.deepEqual(step(line, [0.5, 0.5, 0.5, 0.5], [true, true, false, false]), [2]);
});

test("cascade: high load on the weakest cluster sweeps much of the network, low load on one node does not", () => {
  let seed = 7;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const { network, loaded, reach, weakest } = module.exports;
  const big = [], small = [];
  for (let run = 0; run < 10; run++) {
    const net = network(1440, 700, 86, rand), n = net.nodes.length;
    big.push(weakest(net.nb, loaded(net.base, 0.85), rand, 14).size / n);
    small.push(reach(net.nb, loaded(net.base, 0.2), [Math.floor(rand() * n)]) / n);
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`cascade share: loaded ${mean(big).toFixed(2)} (min ${Math.min(...big).toFixed(2)}), calm ${mean(small).toFixed(2)}`);
  assert.ok(mean(big) > 0.5, `loaded ${mean(big)}`);
  assert.ok(mean(small) < 0.3, `calm ${mean(small)}`);
});
