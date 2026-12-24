import { test } from "node:test";
import assert from "node:assert/strict";
import { pinmonArmor, pinmonElements as elements } from "./index.mjs";
const same = (list, expected) => assert.deepEqual([...list], expected);

test("elements come from paradigms, fit the room and stay", () => {
  const language = (name, bytes, ...paradigms) => ({ name, bytes, paradigms });
  const code = [
    language("Java", 5000, "object-oriented"),
    language("Haskell", 3000, "functional"),
    language("C", 2000, "imperative"),
    language("HTML", 9000),
  ];
  same(elements.learn(code), ["fire"]);
  same(elements.learn(code, [], 2), ["fire", "water"]);
  same(elements.learn(code, ["wind"], 3), ["wind", "fire", "water"]);
  same(elements.learn([], ["wind"]), ["wind"]);
  code[1].usedAt = 9;
  same(elements.learn(code), ["water"]);
  same(elements.teaches({ name: "Elixir" }), ["wind", "water"]);
});

test("every element has armor colors", () => {
  for (const name of elements.names) assert(pinmonArmor.colors[name], name);
});
