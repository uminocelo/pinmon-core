import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pinmonArmor as armor,
  pinmonPicture as picture,
  pinmonSkeleton as skeleton,
} from "./index.mjs";
const player = (id) => ({ id, created: 1767225600000 });
const filled = (row) => row.some(Boolean);
const wears = armor.dress({ head: "apps", arms: "web", legs: "data" }, "fire");
const look = { element: "fire", wears };
const art =
  /^<svg [^<>]+>(<path fill="#[0-9a-f]{6}" d="[\dMhvHZ ]+"\/>)+<\/svg>$/;

test("every mix of limbs stands on the ground inside its picture", () => {
  let n = 0;
  for (const legs of [2, 4, 6])
    for (const arms of [2, 4, 6])
      for (const rank of [0, 1, 4, 6]) {
        const body = skeleton.create(player(++n), { legs, arms });
        const grid = picture.draw(
          ...[rank, body, look, "idle", n % 2 ? "front" : "turned"],
        );
        const name = `${legs} legs, ${arms} arms at rank ${rank}`;
        const feet = grid.slice(picture.ground - 3, picture.ground);
        assert.ok(feet.some(filled), name + " reaches the ground");
        assert.ok(!filled(grid[picture.ground + 1]), name + " is not below it");
        const edges = [
          ...grid[0],
          ...grid.flatMap((row) => [row[0], row.at(-1)]),
        ];
        assert.ok(!edges.some(Boolean), name + " is not cut");
        const pixels = grid.flat().filter(Boolean).length;
        assert.ok(pixels > 700, `${name} is easy to see: ${pixels}`);
      }
});

test("poses differ, and the same pinmon always gives the same picture", () => {
  const body = skeleton.create(player(3)),
    poses = ["idle", "blink", "breathe", "land", "jump", "fall"];
  const all = poses.map((pose) => picture.svg(2, body, look, pose));
  assert.equal(new Set(all).size, poses.length);
  picture.svg(2, skeleton.create(player(4)));
  assert.equal(
    picture.draw(2, body, look, "jump").join(),
    picture.draw(2, body, look, "jump").join(),
  );
  assert.notEqual(all[0], picture.svg(2, body, { ...look, element: "water" }));
  assert.notEqual(all[0], picture.svg(2, body, look, "idle", "front"));
  assert.match(all[0], art);
});

test("a medal is in the middle, and each rank has its own", () => {
  const seen = new Set();
  for (let rank = 0; rank < 7; rank++) {
    const svg = picture.medal(rank, "element", "fire");
    assert.match(svg, art);
    seen.add(svg);
    // Nothing touches the edge of the picture.
    const rows = [...svg.matchAll(/M(\d+) (\d+)h(\d+)/g)].map((found) =>
      found.slice(1).map(Number),
    );
    const left = Math.min(...rows.map(([x]) => x)),
      right = 96 - Math.max(...rows.map(([x, , w]) => x + w)),
      top = Math.min(...rows.map(([, y]) => y)),
      low = 95 - Math.max(...rows.map(([, y]) => y));
    for (const space of [left, right, top, low]) assert.ok(space > 1);
    assert.ok(Math.abs(left - right) < 5 && Math.abs(top - low) < 5);
  }
  assert.equal(seen.size, 7);
  assert.notEqual(
    picture.medal(1, "role", "mid"),
    picture.medal(1, "role", null),
  );
});

test("a capsule has the colors of its pinmon, stands on the ground and opens", () => {
  const body = skeleton.create(player(3));
  const capsules = [0, 1, 2, 3].map((open) => picture.capsule(body, open));
  assert.equal(new Set(capsules).size, 4);
  assert.notEqual(capsules[0], picture.capsule(skeleton.create(player(4))));
  for (const svg of capsules) {
    assert.match(svg, art);
    const rows = [...svg.matchAll(/M\d+ (\d+)h/g)].map(([, y]) => Number(y));
    assert.equal(Math.max(...rows), picture.ground);
  }
});
