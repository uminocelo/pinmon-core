import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { pinmonGenes as genes } from "./index.mjs";
const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const player = (id, change) => ({
  id,
  created: 1767225600000,
  ...change,
});
const polyglot = { polyglot: true };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
test("the ID and creation date each change the pinmon, and repeat it", () => {
  const one = genes.create(player(583231));
  assert(same(one, genes.create(player(583231))));
  for (const change of [{ id: 583232 }, { created: 1767225601000 }])
    assert(!same(one, genes.create({ ...player(583231), ...change })));
  // A changed recipe would silently redraw every pinmon.
  assert.deepEqual({ ...one }, JSON.parse(read("./genes.sample.json")));
});
// Players have these bodies now. If this fails, the recipe changed and their
// pinmons would too. Keep the old recipe for them instead of updating this.
test("no change redraws the pinmons that players already hatched", () => {
  const all = [];
  for (let id = 1; id <= 2000; id++)
    all.push(
      genes.create(
        { id, created: 1200000000000 + id * 86399000 },
        {},
        { polyglot: id % 2 === 0 },
      ),
    );
  assert.equal(
    createHash("sha256").update(JSON.stringify(all)).digest("hex"),
    "086b0ce19b13f565b14fae618ff580dcc493092c1ff560b9e44508c8b1ed4eb8",
  );
});
test("DNA comes from the creation date, not the ID", () => {
  const dna = (change) => genes.create({ ...player(1), ...change }).dna;
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const created = 1300000000000 + i * 86399000;
    assert.equal(dna({ id: i + 1, created }), dna({ created }));
    seen.add(dna({ created }));
  }
  assert.equal(seen.size, 4);
});
const insects = ["butterfly", "moth", "dragonfly", "fly", "mosquito"];
test("bodies follow the rules and every option appears", () => {
  const seen = {};
  for (let id = 1; id <= 4000; id++) {
    const g = genes.create(
      player(id, { created: 1300000000000 + id * 86399000 }),
      {},
      polyglot,
    );
    const { dna, form, legs, arms, tails } = g;
    const level = g.orientation === "horizontal";
    const bodies = {
      terrestrial: level ? (legs ? ["walker"] : ["snake"]) : ["upright"],
      aquatic: level
        ? legs
          ? ["walker"]
          : ["snake", "fish", "shark", "whale"]
        : legs
          ? ["upright", "squid", "octopus", "jellyfish"]
          : ["sea snake", "seahorse"],
      aerial: level ? insects : ["bird"],
      amphibious: legs
        ? ["frog", "toad", "salamander", "newt", "axolotl"]
        : ["caecilian"],
    }[dna];
    assert(bodies.includes(form), JSON.stringify(g));
    if (form === "upright") assert([2, 4].includes(legs));
    if (form === "octopus") assert.equal(legs, 8);
    // No legs, no tail.
    if (!legs) assert.equal(tails, 0);
    assert.equal(dna === "aerial", g.wings !== "none");
    if (dna === "aerial") assert(legs >= 2);
    if (insects.includes(form)) assert.equal(legs + arms, 6);
    if (form === "bird") assert(legs === 2 && arms === 0 && tails > 0);
    if (dna === "amphibious") {
      assert.equal(legs + arms, legs ? 4 : 0);
      const tailed = ["salamander", "newt", "axolotl"].includes(form);
      assert.equal(tails, tailed ? 1 : 0);
    }
    // Arms take the place of fins on horizontal sea animals.
    if (dna === "aquatic") {
      assert.equal(g.fins === "none", level);
      if (level) assert(arms >= 2 && g.ears !== "fin");
    }
    if (["terrestrial", "aerial"].includes(dna)) {
      assert.equal(g.fins, "none");
      assert.notEqual(g.feet, "webbed");
    }
    assert(g.tails <= { small: 1, medium: 5, long: 9 }[g.tailLength]);
    if (g.wings !== "none" || ["sail", "full"].includes(g.fins))
      assert.notEqual(g.back, "shell");
    for (const color of [g.coat, g.second, g.accent])
      assert.match(color, /^#[0-9a-f]{6}$/);
    for (const gene in genes.limits) {
      assert(genes.limits[gene].includes(g[gene]), gene);
      (seen[gene] ??= new Set()).add(g[gene]);
    }
  }
  for (const [gene, list] of Object.entries(genes.limits))
    assert.equal(seen[gene].size, list.length, gene);
});
test("markings need the Polyglot badge", () => {
  assert.equal(genes.create(player(1)).markings, "none");
  const asked = { markings: "bands" };
  assert.equal(genes.create(player(1), asked).markings, "none");
  assert.equal(genes.create(player(1), asked, polyglot).markings, "bands");
  // Earning the badge changes nothing else.
  const { markings: a, ...before } = genes.create(player(7));
  const { markings: b, ...after } = genes.create(player(7), {}, polyglot);
  assert(same(before, after));
});
test("fixed genes are kept, and the others make room for them", () => {
  const spider = { orientation: "horizontal", legs: 8, tails: 9 };
  for (let id = 1; id <= 300; id++) {
    const kept = genes.create(player(id), spider);
    assert.equal(kept.legs, 8);
    assert.equal(kept.tails, 9);
    assert.equal(kept.tailLength, "long");
    assert.equal(genes.create(player(id), { wings: "insect" }).dna, "aerial");
    // Any single choice is possible for every player.
    for (const [gene, list] of Object.entries(genes.limits)) {
      const value = list[id % list.length];
      const g = genes.create(player(id), { [gene]: value }, polyglot);
      assert.equal(g[gene], value);
      assert(genes.possible(g));
    }
  }
  for (const legs of [1, 3, 9, -2, "8", null])
    assert([0, 2, 4, 6, 8].includes(genes.create(player(1), { legs }).legs));
  // Three genes that cannot go together.
  const three = { dna: "terrestrial", orientation: "vertical", legs: 8 };
  assert(!genes.possible(three));
  assert.notEqual(genes.create(player(1), three).legs, 8);
  // The first of two choices that cannot go together wins.
  const g = genes.create(player(1), { dna: "aquatic", wings: "feather" });
  assert.equal(g.wings, "none");
  assert.match(genes.create(player(1), { coat: "url(x)" }).coat, /^#/);
});
test("elements come from paradigms, fit the stage and stay", () => {
  const language = (name, bytes, ...paradigms) => ({ name, bytes, paradigms });
  const code = [
    language("Java", 5000, "object-oriented"),
    language("Haskell", 3000, "functional"),
    language("C", 2000, "imperative"),
    language("HTML", 9000),
  ];
  assert.deepEqual(genes.learn(code), ["fire"]);
  assert.deepEqual(genes.learn(code, [], 1), ["fire", "water"]);
  assert.deepEqual(genes.learn(code, ["wind"], 2), ["wind", "fire", "water"]);
  assert.deepEqual(genes.learn([], ["wind"]), ["wind"]);
  code[1].usedAt = 9;
  assert.deepEqual(genes.learn(code), ["water"]);
  assert.deepEqual(genes.teaches({ name: "Elixir" }), ["wind", "water"]);
});
test("every pair of elements has its own name", () => {
  const five = genes.elements.slice(1);
  assert.equal(new Set(genes.combine(five)).size, 10);
  assert.deepEqual([...genes.combine(["water", "fire"])], ["Steam"]);
  assert.equal(genes.combine(["fire"]).length, 0);
});
