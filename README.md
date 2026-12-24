# pinmon-core

The body of every pinmon: its genes, 3D shape and pictures. [Pingit](https://github.com/uminocelo/pingit) and the Pingit Incubator share this code, so both always draw the same pinmon. Plain JavaScript, with no build step and no dependencies.

| File | What it does |
|---|---|
| `math.js` | Vectors and matrices |
| `body.js` | Pingit's first pinmon in 3D, and the head, arms and joints that all bodies share |
| `genes.js` | Draws the genes, and decides which elements the languages teach |
| `creature.js` | Builds and moves the 3D body of a set of genes |
| `picture.js` | Draws a body as pixel art, without a graphics card. Also draws the egg |

## Use it

In a page, load the five files in that order with script tags. In Node 24 or newer:

```js
import { pinmonGenes, pinmonPicture } from "./pinmon-core/index.mjs";

const genes = pinmonGenes.create({ id: 583231, created: 1295981076000 });
const svg = pinmonPicture.svg(0, genes, ["water"]);
```

- `id` is the GitHub ID and `created` the date GitHub created the account, in milliseconds. Both are public and never change, so a username is enough to know a pinmon.
- `svg(stage, genes, elements, pose, view)`: stages go from 0 (Intern) to 4 (Specialist). Poses are `idle`, `blink`, `breathe`, `jump`, `fall` and `land`. Views are `turned` for menus and `front` for flat games.
- `egg(genes, cracks)` takes 0 to 3 cracks.

## The recipe is frozen

The same ID and date must always give the same pinmon. `genes.test.mjs` compares 2,000 of them with a saved hash. If it fails, the change would redraw pinmons that players already have. Add a new recipe next to the old one instead of updating the hash.

## Check

```sh
node --test
```
