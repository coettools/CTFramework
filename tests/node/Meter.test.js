import assert from "node:assert/strict";
import test from "node:test";
import { Meter } from "../../src/components/Meter.js";

const Read = (options) => Object.fromEntries(Meter({ Label: "Capacity", Max: 200, ...options }).props.values.map(({ name, value }) => [name, value]));

test("Meter exposes the clamped reading and announces the actual overflow", () => {
  const rated = Read({ Value: 140, Tone: "#b9b2a6" });
  assert.equal(rated["aria-valuenow"], 140);
  assert.equal(rated["aria-valuetext"], null);
  assert.match(rated.style, /70%; --_ct-meter-tone: #b9b2a6/);

  const overflow = Read({ Value: 210 });
  assert.equal(overflow["aria-valuenow"], 200);
  assert.equal(overflow["aria-valuetext"], "210, above maximum 200");
  assert.equal(overflow["data-warning"], true);
  assert.match(overflow.style, /100%/);

  const underflow = Read({ Value: -1, Min: 10 });
  assert.equal(underflow["aria-valuenow"], 10);
  assert.equal(underflow["data-warning"], true);
  assert.match(underflow.style, / 0%/);
});

test("Meter evaluates low, high and optimum and rejects invalid ranges", () => {
  const warning = (Value, Optimum) => Read({ Value, Optimum, Low: 25, High: 150 })["data-warning"];
  assert.equal(warning(20, 15), false);
  assert.equal(warning(75, 15), true);
  assert.equal(warning(75, 175), true);
  assert.equal(warning(150, 175), false);
  assert.equal(warning(25, 100), false);
  assert.equal(warning(160, 100), true);
  assert.throws(() => Read({ Value: 2, Min: 200 }), /range/);
  assert.throws(() => Read({ Value: 2, Low: 70, High: 30 }), /Low/);
  assert.throws(() => Read({ Value: 2, Tone: "red; width: 100px" }), /CSS color/);
});
