import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pinmonArmor as armor,
  pinmonBody as body,
  pinmonIcons as icons,
  pinmonMedals as medals,
  pinmonRobot as robot,
  pinmonSkeleton as skeleton,
} from "./index.mjs";
const player = (id) => ({ id, created: 1767225600000 });
const families = Object.keys(armor.families);
const suit = (n, element = "fire") => ({
  element,
  wears: armor.dress(
    {
      head: families[n % 6],
      arms: families[(n + 1) % 6],
      legs: families[(n + 2) % 6],
    },
    element,
  ),
  skills: {
    ...{ head: ["fire"], right: ["monk"], left: ["monk", 1] },
    legs: ["wind"],
  },
});
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// The lowest and highest points once every joint is in place.
function reach(parts, angles) {
  let low = Infinity,
    high = -Infinity;
  for (const [i, m] of body.arrange(parts, identity, angles).entries())
    for (const data of [parts[i].solid, parts[i].flat])
      for (let k = 0; k < data.length; k += 9) {
        const y =
          m[1] * data[k] + m[5] * data[k + 1] + m[9] * data[k + 2] + m[13];
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
  return { low, high };
}
const names = (parts) => parts.map(({ name }) => name);

test("every mix of limbs and ranks is valid and stands on the ground", () => {
  let n = 0;
  for (const legs of [2, 4, 6])
    for (const arms of [2, 4, 6])
      for (let rank = 0; rank < 7; rank++) {
        const genes = skeleton.create(player(++n), { legs, arms });
        const parts = robot.build(rank, genes, suit(n));
        const all = names(parts);
        assert.equal(new Set(all).size, all.length);
        assert.equal(all.filter((name) => /^leg[LR]/.test(name)).length, legs);
        assert.equal(all.filter((name) => /^arm[LR]/.test(name)).length, arms);
        for (const { name, parent, solid, flat } of parts) {
          if (parent) assert(all.indexOf(parent) < all.indexOf(name), name);
          for (const data of [solid, flat]) {
            assert.equal(data.length % 27, 0);
            assert(data.every(Number.isFinite), name);
          }
        }
        const { low, high } = reach(parts, {});
        assert(Math.abs(low) < 0.02, `feet at ${low}`);
        assert(high > 0.6 && high < 1.9, `top at ${high}`);
        for (const time of [90, 260, 430]) {
          const step = reach(parts, robot.pose(genes, time, true, false));
          assert(step.low > -0.06, `a foot sinks to ${step.low}`);
        }
      }
});

test("armor grows with rank, and a bare skeleton wears none", () => {
  const genes = skeleton.create(player(1), { legs: 2, arms: 2 });
  const at = (rank, look = suit(0)) => names(robot.build(rank, genes, look));
  assert(!at(0).includes("helmet"));
  for (const [rank, piece] of [
    [1, "helmet"],
    [3, "chest"],
    [6, "ring"],
  ]) {
    assert(at(rank).includes(piece), piece);
    assert(!at(rank - 1).includes(piece), piece);
  }
  // Any place can be empty, and an unknown piece is not worn.
  assert(robot.build(6, genes, {}).length > 0);
  assert(robot.build(6, genes, { wears: { head: "constructor" } }).length > 0);
});

test("skills show on the head, arms and legs", () => {
  const genes = skeleton.create(player(1), { legs: 2, arms: 2 });
  const at = (skills) =>
    names(robot.build(0, genes, { skills })).filter((name) =>
      name.startsWith("device"),
    );
  assert.deepEqual([...at({})], []);
  assert.deepEqual([...at({ head: ["fire"] })], ["deviceHead"]);
  assert.equal(at(suit(0).skills).length, 5);
});

test("languages choose the armor", () => {
  const code = (sizes) =>
    armor.pick(Object.entries(sizes).map(([name, bytes]) => ({ name, bytes })));
  const wear = (head, arms, legs) => ({ head, arms, legs });
  assert.deepEqual(
    { ...code({ Rust: 500, Python: 300, Haskell: 200 }) },
    wear("systems", "scripting", "functional"),
  );
  assert.deepEqual(
    { ...code({ Go: 9, C: 1 }) },
    {
      ...wear("systems", "systems", "systems"),
    },
  );
  // A family needs 5% of the code.
  assert.equal(code({ Go: 960, Python: 40 }).arms, "systems");
  assert.deepEqual({ ...code({}) }, wear("web", "web", "web"));
  assert.equal(
    armor.familyOf({ name: "New", paradigms: ["functional"] }),
    "functional",
  );
});

test("reduced motion stays still, and walking moves the legs in turn", () => {
  const genes = skeleton.create(player(1), { legs: 2, arms: 2 });
  assert.equal(Object.keys(robot.pose(genes, 140, true, true)).length, 0);
  const { legL0, legR0 } = robot.pose(genes, 140, true, false);
  assert(Math.abs(legL0.turn[0] + legR0.turn[0]) < 1e-9);
  assert.notEqual(legL0.turn[0], 0);
});

test("a medal shows its icon, and gets more on its rim with rank", () => {
  const size = ({ solid }) => solid.length;
  for (const name in icons) {
    const kind = armor.colors[name] ? "element" : "class";
    assert(medals.build(1, kind, name).flat.length > 0, name);
  }
  const empty = medals.build(1, "role");
  assert.equal(empty.flat.length, 0);
  assert(size(empty) > 0);
  assert(size(medals.build(6, "role", "mid")) > size(empty));
});
