import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("art pipeline skill enforces HD-2D + 2.5D and Blockbench workflow", () => {
  const skill = readFileSync(new URL("../docs/art-pipeline/SKILL.md", import.meta.url), "utf8");
  assert.match(skill, /HD-2D \+ 2\.5D/);
  assert.match(skill, /web\.blockbench\.net/);
  assert.match(skill, /single flattened generated map image/);
  assert.match(skill, /permanent safe zone/);
});

test("art manifest declares project style", () => {
  const data = JSON.parse(readFileSync(new URL("../assets/art-pipeline/manifest.json", import.meta.url), "utf8"));
  assert.equal(data.artDirection, "HD-2D + 2.5D");
  assert.ok(Array.isArray(data.assets));
});
