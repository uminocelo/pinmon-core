// The browser scripts, ready for Node. A page loads the same files, in this
// order, with script tags.
import { readFileSync } from "node:fs";
import vm from "node:vm";
export const files = [
  "math.js",
  "body.js",
  "genes.js",
  "creature.js",
  "picture.js",
];
const code = files
  .map((file) => readFileSync(new URL(file, import.meta.url), "utf8"))
  .join("\n");
const names =
  "{ pinmonMath, pinmonBody, pinmonGenes, pinmonCreature, pinmonPicture }";
export const {
  pinmonMath,
  pinmonBody,
  pinmonGenes,
  pinmonCreature,
  pinmonPicture,
} = vm.runInThisContext(`(() => { ${code}\nreturn ${names}; })()`, {
  filename: "pinmon-core",
});
