# pinmon-core

The body of every pinmon: a robot with a skeleton, armor and medals. [Pingit](https://github.com/uminocelo/pingit) loads this code in the browser and in its server, so both always draw the same pinmon. Plain JavaScript, with no build step and no dependencies.

| File          | What it does                                                                |
| ------------- | --------------------------------------------------------------------------- |
| `math.js`     | Vectors and matrices                                                        |
| `body.js`     | The solid shapes that robots are made of, and their joints                  |
| `elements.js` | Decides which elements the languages teach                                  |
| `icons.js`    | The icons of elements, classes and roles                                    |
| `skeleton.js` | Draws the skeleton of a player: limbs, height, build, head, eyes and colors |
| `armor.js`    | Six families of armor, and which one the languages choose                   |
| `pieces.js`   | Every armor piece, who starts with it, and what an outfit may hold          |
| `medals.js`   | Medals, and the devices that show skills on a robot                         |
| `robot.js`    | Builds and moves the 3D robot                                               |
| `picture.js`  | Draws robots, medals and the capsule as pixel art, without a graphics card  |

## Use it

In a page, load the ten files in that order with script tags. In Node 24 or newer:

```js
import {
  pinmonArmor,
  pinmonPicture,
  pinmonSkeleton,
} from "./pinmon-core/index.mjs";

const genes = pinmonSkeleton.create({ id: 583231, created: 1295981076000 });
const sets = pinmonArmor.pick([{ name: "Ruby", bytes: 5000 }]);
const look = {
  element: "water",
  wears: pinmonArmor.dress(sets, "water"),
  skills: { head: ["water"], right: ["bard", 1] },
};
const svg = pinmonPicture.svg(4, genes, look);
```

- `id` is the GitHub ID and `created` the date GitHub created the account, in milliseconds. Both are public and never change.
- `svg(rank, genes, look, pose, view)`: ranks go from 0 (Unranked) to 6 (Master). Poses are `idle`, `blink`, `breathe`, `jump`, `fall` and `land`. Views are `turned` for menus and `front` for flat games.
- `wears` has a piece for each of the eight places in `pinmonArmor.places`. A place can be empty.
- `pinmonPieces.wear(wears, { head: "data", chest: "" })` changes some places. An empty name leaves a place empty, and the others stay automatic.
- `skills` names the icon on the head, right arm, left arm and legs. A 1 after it marks the second skill of a class.
- `medal(rank, kind, name)` draws an `element`, `class` or `role` medal, and an empty one without a name.
- `piece(place, kind, element, shape)` draws one armor piece, or only its shape.
- `capsule(genes, open)` goes from 0, closed, to 3.

## The recipe is frozen

The same ID and date must always give the same skeleton. `skeleton.test.mjs` compares 2,000 of them with a saved hash. If it fails, the change would redraw pinmons that players already have. Add a new recipe next to the old one instead of updating the hash.

## Check

```sh
node --test
```
