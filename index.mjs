// The browser scripts, ready for Node. A page loads the same files, in this
// order, with script tags.
import { readFileSync } from "node:fs";
import vm from "node:vm";
export const files = [
  "math.js",
  "body.js",
  "elements.js",
  "icons.js",
  "skeleton.js",
  "armor.js",
  "pieces.js",
  "medals.js",
  "robot.js",
  "picture.js",
];
const code = files
  .map((file) => readFileSync(new URL(file, import.meta.url), "utf8"))
  .join("\n");
const names = `{ pinmonBody, pinmonElements, pinmonIcons, pinmonSkeleton,
  pinmonArmor, pinmonPieces, pinmonMedals, pinmonRobot, pinmonPicture }`;
export const {
  pinmonBody,
  pinmonElements,
  pinmonIcons,
  pinmonSkeleton,
  pinmonArmor,
  pinmonPieces,
  pinmonMedals,
  pinmonRobot,
  pinmonPicture,
} = vm.runInThisContext(`(() => { ${code}\nreturn ${names}; })()`, {
  filename: "pinmon-core",
});
