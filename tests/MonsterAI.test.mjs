import test from "node:test";
import assert from "node:assert/strict";
import { calculateMonsterSeparation, resolveMonsterIntent } from "../src/data/MonsterAI.js";

test("monster intent respects safe zones and leash range", () => {
  assert.deepEqual(resolveMonsterIntent({ distance: 2, attackRange: 3, aggroRadius: 8, inSafeZone: true }), { aggro: false, state: "patrol" });
  assert.deepEqual(resolveMonsterIntent({ distance: 20, attackRange: 3, aggroRadius: 8, wasAggro: true }), { aggro: false, state: "patrol" });
});

test("monster separation pushes away from nearby allies with bounded strength", () => {
  const result = calculateMonsterSeparation({ x: 0, z: 0 }, [{ x: .6, z: 0, index: 1 }], 0);
  assert.ok(result.x < 0);
  assert.equal(result.z, 0);
  assert.ok(Math.abs(Math.hypot(result.x, result.z) - .42) < 1e-9);
});

test("monster separation is zero outside the local radius", () => {
  assert.deepEqual(calculateMonsterSeparation({ x: 0, z: 0 }, [{ x: 2, z: 0, index: 1 }]), { x: 0, z: 0 });
});

test("overlapping monsters receive deterministic separation", () => {
  const a = calculateMonsterSeparation({ x: 0, z: 0 }, [{ x: 0, z: 0, index: 1 }], 0);
  const b = calculateMonsterSeparation({ x: 0, z: 0 }, [{ x: 0, z: 0, index: 1 }], 0);
  assert.deepEqual(a, b);
  assert.ok(Math.hypot(a.x, a.z) > 0);
});
