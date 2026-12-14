import test from "node:test";
import assert from "node:assert/strict";
import { resolveAxisSeparatedMovement } from "../src/data/MovementCollision.js";

test("movement collision resolves both axes when the path is clear", () => {
  assert.deepEqual(
    resolveAxisSeparatedMovement({ x: 0, z: 0 }, { x: 2, z: -3 }),
    { x: 2, z: -3, movedX: 2, movedZ: -3 }
  );
});

test("movement collision slides along a wall instead of stopping completely", () => {
  const result = resolveAxisSeparatedMovement(
    { x: 0, z: 0 },
    { x: 2, z: 3 },
    (x, z) => x > 1 && z < 1
  );
  assert.equal(result.x, 0);
  assert.equal(result.z, 3);
});

test("movement collision checks the second axis against the resolved first axis", () => {
  const result = resolveAxisSeparatedMovement(
    { x: 0, z: 0 },
    { x: 2, z: 2 },
    (x, z) => x >= 2 || z >= 2
  );
  assert.deepEqual(result, { x: 0, z: 0, movedX: 0, movedZ: 0 });
});

test("movement collision safely handles non-finite target coordinates", () => {
  assert.deepEqual(
    resolveAxisSeparatedMovement({ x: 4, z: 5 }, { x: Number.NaN, z: Infinity }),
    { x: 4, z: 5, movedX: 0, movedZ: 0 }
  );
});
