import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pinmonArmor as armor,
  pinmonPicture as picture,
  pinmonPieces as pieces,
  pinmonRobot as robot,
  pinmonSkeleton as skeleton,
} from "./index.mjs";
const auto = armor.dress({ head: "web", arms: "data", legs: "apps" }, "fire");

test("every piece has a name of its own, and saved ids never change", () => {
  assert.equal(pieces.list.length, 47);
  for (const key of ["id", "name"])
    assert.equal(new Set(pieces.list.map((piece) => piece[key])).size, 47);
  // Players own these ids. Only add to this list.
  assert.deepEqual(
    pieces.places.map(({ id }) => [id, armor.places[id].join()]),
    ["head", "shoulders", "chest", "back", "right", "left", "forearms"]
      .concat("legs")
      .map((place) => [
        place,
        place === "shoulders"
          ? "earth,fire,water,wind,spirit"
          : "web,scripting,systems,apps,data,functional",
      ]),
  );
});

test("languages and elements give the first pieces", () => {
  const code = [
    { name: "Ruby", bytes: 900 },
    { name: "Go", bytes: 80 },
    { name: "SQL", bytes: 20 },
  ];
  assert.deepEqual(armor.strongest(code), ["scripting", "systems"]);
  const own = pieces.starter(armor.strongest(code), ["wind"]);
  assert.equal(own.length, 15);
  assert(own.includes("shoulders-wind") && !own.includes("head-data"));
  // The automatic set is always made of pieces that the player has.
  const set = armor.dress(armor.pick(code), "wind");
  assert(pieces.allowed(set, own));
  assert.deepEqual(pieces.starter([], []), []);
});

test("an outfit changes only the places it names", () => {
  assert.deepEqual(pieces.wear(auto, null), auto);
  assert.deepEqual(pieces.wear(auto, { head: "data", chest: "" }), {
    ...{ ...auto, head: "data", chest: null },
  });
  // Unknown pieces and places are left out.
  assert.deepEqual(
    pieces.wear(auto, { head: "gold", tail: "web", tail2: "" }),
    auto,
  );
  const own = ["head-web", "legs-data"];
  assert(pieces.allowed({}, own));
  assert(pieces.allowed({ head: "web", legs: "data", back: "" }, own));
  for (const bad of [
    ...[{ head: "data" }, { chest: "web" }, { head: "gold" }, { tail: "" }],
    ...[{ head: null }, { toString: "" }],
  ])
    assert(!pieces.allowed(bad, own), JSON.stringify(bad));
});

test("each piece shows from the rank in the list, and has its own picture", () => {
  const seen = new Set();
  const body = skeleton.create({ id: 5, created: 1767225600000 });
  const size = (rank, wears) =>
    robot
      .build(rank, body, { element: "fire", wears })
      .reduce((n, { solid, flat }) => n + solid.length + flat.length, 0);
  for (const { place, kind, name } of pieces.list) {
    const { rank } = pieces.places.find(({ id }) => id === place);
    assert.equal(size(rank - 1, { [place]: kind }), size(rank - 1, {}), name);
    assert.notEqual(size(rank, { [place]: kind }), size(rank, {}), name);
    const svg = picture.piece(place, kind, "fire");
    assert.match(svg, /<path/, name);
    seen.add(svg);
    const shape = picture.piece(place, kind, "fire", true);
    assert.equal(shape.match(/<path/g).length, 1, name);
  }
  assert.equal(seen.size, 47);
});
