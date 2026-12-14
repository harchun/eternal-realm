import test from "node:test";
import assert from "node:assert/strict";
import { FixedStepLoop } from "../src/engine/FixedStepLoop.js";

test("fixed-step loop produces equal simulation steps at different render rates", () => {
  const run = rate => {
    let updates = 0;
    const loop = new FixedStepLoop({ update: dt => { assert.equal(dt, 1/60); updates++; }, step: 1/60 });
    loop.advance(0);
    for (let frame=1; frame<=rate; frame++) loop.advance(frame*1000/rate);
    return updates;
  };
  assert.equal(run(30), 60);
  assert.equal(run(60), 60);
  assert.equal(run(120), 60);
});

test("large frame stalls are clamped and catch-up work is bounded", () => {
  let updates = 0, alpha = -1;
  const loop = new FixedStepLoop({ update: () => updates++, render: value => { alpha=value; }, step: .01, maxFrameDelta: .25, maxSteps: 5 });
  loop.advance(0);
  const result = loop.advance(5000);
  assert.equal(result.steps, 5);
  assert.equal(updates, 5);
  assert.ok(loop.droppedTime >= 4.75);
  assert.ok(alpha >= 0 && alpha < 1);
});

test("clock reset avoids simulating time spent in a hidden tab", () => {
  let updates = 0;
  const loop = new FixedStepLoop({ update: () => updates++, step: .02 });
  loop.advance(100); loop.advance(120);
  loop.resetClock(); loop.advance(90000); loop.advance(90020);
  assert.equal(updates, 2);
});

test("start and stop are idempotent and cancel the pending frame", () => {
  let callback, cancelled = null, nextId = 1;
  const loop = new FixedStepLoop({ update() {}, requestFrame: cb => { callback=cb; return nextId++; }, cancelFrame: id => { cancelled=id; } });
  assert.equal(loop.start(), true);
  assert.equal(loop.start(), false);
  const id=loop.frameId;
  assert.equal(loop.stop(), true);
  assert.equal(cancelled,id);
  assert.equal(loop.stop(), false);
  assert.equal(loop.running,false);
});

test("invalid timing configuration is rejected", () => {
  assert.throws(() => new FixedStepLoop({ update() {}, step: 0 }), RangeError);
  assert.throws(() => new FixedStepLoop({ update: null }), TypeError);
});
