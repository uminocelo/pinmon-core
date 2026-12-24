import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { pinmonSkeleton as skeleton } from "./index.mjs";
const player = (id) => ({ id, created: 1200000000000 + id * 86399000 });

test("the ID and creation date each change the robot, and repeat it", () => {
  const one = skeleton.create(player(583231));
  assert.deepEqual(one, skeleton.create(player(583231)));
  for (const change of [{ id: 583232 }, { created: 1767225601000 }])
    assert.notDeepEqual(one, skeleton.create({ ...player(583231), ...change }));
});

// Players have these robots. If this fails, the recipe changed and their
// pinmons would too. Keep the old recipe for them instead of updating this.
test("no change redraws the robots that players already have", () => {
  const all = [];
  for (let id = 1; id <= 2000; id++) all.push(skeleton.create(player(id)));
  assert.equal(
    createHash("sha256").update(JSON.stringify(all)).digest("hex"),
    "08fa6a5c12c0524550e2bf49f96dbfdc6c16f803225edfbfe10d25baa6c595f0",
  );
});

test("limbs come in pairs, and every option appears", () => {
  const seen = {},
    count = 4000;
  for (let id = 1; id <= count; id++) {
    const genes = skeleton.create(player(id));
    for (const [gene, list] of Object.entries(skeleton.limits)) {
      assert(list.includes(genes[gene]), gene);
      seen[gene] ??= {};
      seen[gene][genes[gene]] = (seen[gene][genes[gene]] ?? 0) + 1;
    }
    for (const color of skeleton.colors)
      assert.match(genes[color], /^#[0-9a-f]{6}$/);
  }
  for (const [gene, list] of Object.entries(skeleton.limits))
    assert.equal(Object.keys(seen[gene]).length, list.length, gene);
  for (const limb of ["legs", "arms"]) {
    assert.deepEqual([...skeleton.limits[limb]], [2, 4, 6]);
    // Most robots have two.
    assert(seen[limb][2] / count > 0.65 && seen[limb][2] / count < 0.75);
  }
});

test("fixed genes are kept, and unknown ones are not", () => {
  const made = skeleton.create(player(1), { legs: 6, shell: "#123456" });
  assert.equal(made.legs, 6);
  assert.equal(made.shell, "#123456");
  const { legs, shell, ...rest } = made;
  const { legs: a, shell: b, ...drawn } = skeleton.create(player(1));
  assert.deepEqual(rest, drawn);
  assert.deepEqual(
    skeleton.create(player(1), { legs: 3, arms: "2", shell: "url(x)" }),
    skeleton.create(player(1)),
  );
});
