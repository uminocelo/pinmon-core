// The armor pieces that a player can own and wear. A piece changes only the
// look. Saved ids look like "head-web", so never rename a place or a kind.
const pinmonPieces = (() => {
  const { light, shoulders, full, jets } = pinmonArmor.steps;
  // What a piece is called, where it goes, and the rank that shows it.
  const places = Object.entries({
    head: ["Head", "helmet", light],
    shoulders: ["Shoulders", "shoulders", shoulders],
    chest: ["Chest", "chest plate", shoulders],
    back: ["Back", "back piece", jets],
    right: ["Right hand", "right hand", full],
    left: ["Left hand", "left hand", full],
    forearms: ["Forearms", "forearms", light],
    legs: ["Legs", "boots", light],
  }).map(([id, [name, noun, rank]]) => ({ id, name, noun, rank }));
  const kindName = (kind) =>
    pinmonArmor.families[kind]?.name ?? kind[0].toUpperCase() + kind.slice(1);
  // Pieces that are easy to recognize are called what they are.
  const called = Object.fromEntries(
    Object.entries({
      head: "Antenna helmet,Winged helmet,Horned helmet,Knight helmet,Dish helmet,Crystal crown",
      back: "Solar panels,Wings,Jets,Cape,Tape reels,Floating crystals",
      right: "Ring blaster,Blade,Drill,Giant fist,Telescope,Crystal claw",
      left: "Round shield,Fins,Plate shield,Kite shield,Disc shield,Crystal shield",
    }).flatMap(([place, names]) =>
      names
        .split(",")
        .map((name, i) => [place + "-" + pinmonArmor.places[place][i], name]),
    ),
  );
  const list = places.flatMap(({ id: place, noun }) =>
    pinmonArmor.places[place].map((kind) => ({
      ...{ id: place + "-" + kind, place, kind },
      name: called[place + "-" + kind] ?? kindName(kind) + " " + noun,
    })),
  );
  const isPiece = (place, kind) =>
    Object.hasOwn(pinmonArmor.places, place) &&
    pinmonArmor.places[place].includes(kind);
  // Language families give their pieces, and learned elements their shoulders.
  const starter = (families, elements = []) =>
    list
      .filter(({ place, kind }) =>
        (place === "shoulders" ? elements : families).includes(kind),
      )
      .map(({ id }) => id);
  // An outfit names a kind for each place that the player dressed, and "" for
  // one left empty. The other places stay automatic, and so does a kind that
  // this version does not know.
  const wear = (automatic, outfit) => ({
    ...automatic,
    ...Object.fromEntries(
      Object.entries(outfit ?? {})
        .filter(([place, kind]) =>
          kind === ""
            ? Object.hasOwn(pinmonArmor.places, place)
            : isPiece(place, kind),
        )
        .map(([place, kind]) => [place, kind || null]),
    ),
  });
  // Whether every piece exists and is owned.
  const allowed = (outfit, owned) =>
    Object.entries(outfit).every(
      ([place, kind]) =>
        Object.hasOwn(pinmonArmor.places, place) &&
        (kind === "" ||
          (isPiece(place, kind) && owned.includes(place + "-" + kind))),
    );
  return { places, list, kindName, starter, wear, allowed };
})();
