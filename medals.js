// The three medals of a player, and the devices that show skills on a robot.
const pinmonMedals = (() => {
  const cream = "#fff4d8",
    socket = "#23213f";
  // The rim of the medals at each rank, then the color of its details.
  const metals = [
    ["#5d6078", "#5d6078"],
    ["#8d93a6", "#6f7488"],
    ["#e3eaf5", "#aab4c8"],
    ["#ffc93d", "#d9932a"],
    ["#a9f0dc", "#5fc7b0"],
    ["#8fe3ff", "#ffffff"],
    ["#ffcf52", "#ff7ad9"],
  ];
  const faces = { class: "#b8325f", role: "#2d5fc4" };
  const grids = new Map();
  // The icons are drawn with straight lines on a grid of 24, so every one is
  // a few rectangles.
  function boxes(path) {
    if (grids.has(path)) return grids.get(path);
    const edges = [];
    let x = 0,
      y = 0,
      start = [0, 0];
    const to = (nx, ny) => {
      if (ny !== y) edges.push([x, Math.min(y, ny), Math.max(y, ny)]);
      [x, y] = [nx, ny];
    };
    for (const [, letter, text] of path.matchAll(/([MhHvVz])([^MhHvVz]*)/g)) {
      const [a, b] = text.trim().split(/[ ,]+/).map(Number);
      if (letter === "M") [x, y] = start = [a, b];
      if (letter === "h") to(x + a, y);
      if (letter === "H") to(a, y);
      if (letter === "v") to(x, y + a);
      if (letter === "V") to(x, a);
      if (letter === "z") to(...start);
    }
    const made = [];
    let open = new Map();
    for (let row = 0; row <= 24; row++) {
      const cuts = edges
        .filter(([, a, b]) => row >= a && row < b)
        .map(([x]) => x)
        .sort((a, b) => a - b);
      const next = new Map();
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const key = cuts[i] + " " + cuts[i + 1];
        // The same run on the next row makes the rectangle taller.
        next.set(key, open.get(key) ?? [cuts[i], cuts[i + 1], row]);
      }
      for (const [key, [a, b, top]] of open)
        if (!next.has(key)) made.push([a, b, top, row]);
      open = next;
    }
    grids.set(path, made);
    return made;
  }
  function icon(out, name, half, color, z) {
    const tone = [1, 3, 5].map(
      (i) => parseInt(color.slice(i, i + 2), 16) / 255,
    );
    for (const [a, b, top, end] of boxes(pinmonIcons[name])) {
      const [x0, x1] = [a, b].map((v) => (v / 12 - 1) * half),
        [y0, y1] = [end, top].map((v) => (1 - v / 12) * half);
      for (const [x, y] of [
        ...[
          [x0, y0],
          [x1, y0],
          [x1, y1],
        ],
        ...[
          [x0, y0],
          [x1, y1],
          [x0, y1],
        ],
      ])
        out.push(x, y, z, 0, 0, 1, ...tone);
    }
  }
  // A medal looks forward. Better ranks have more on their rim.
  function medal(kit, made, name, face) {
    const { rank } = kit;
    const [rim, detail] = metals[rank];
    const disc = (out, steps, tones, options) =>
      kit.put(out, [0, 0, 0], [Math.PI / 2, 0, 0], (o) =>
        kit.lathe(o, steps, tones, options),
      );
    if (rank >= 5)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        kit.put(
          made.solid,
          [Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.004],
          [0, 0, a - Math.PI / 2],
          (o) =>
            kit.plate(
              o,
              [
                [-0.009, 0],
                [0.009, 0],
                [0, 0.0155],
              ],
              0.008,
              i % 2 ? detail : rim,
            ),
        );
      }
    disc(
      made.solid,
      [
        [0, 0.034],
        [0.007, 0.034],
        [0.012, 0.0305],
        [0.012, 0.0275],
        [0.009, 0.0265],
      ],
      [rim, rim, rim, rim, rank >= 3 ? detail : rim, name ? face : socket],
      { n: rank >= 4 ? 8 : 18 },
    );
    if (rank === 4)
      for (const a of [0.785, 2.356, 3.927, 5.498])
        kit.blob(
          made.solid,
          [Math.cos(a) * 0.034, Math.sin(a) * 0.034, 0.007],
          [0.006, 0.006, 0.006],
          detail,
          ...[2, 0, 6],
        );
    if (name) icon(made.flat, name, 0.023, cream, 0.0105);
  }
  // Element skills are round and class skills square. A small light tells the
  // two skills of a class apart.
  function device(kit, name, parent, at, turn, [art, second]) {
    const made = kit.part(name, at, parent, turn);
    const round = Object.hasOwn(pinmonArmor.colors, art);
    const face = round ? pinmonArmor.colors[art][1] : faces.class;
    const light = round ? pinmonArmor.colors[art][3] : cream;
    kit.put(made.solid, [0, 0, 0], [Math.PI / 2, 0, 0], (o) =>
      kit.lathe(
        o,
        [
          [-0.012, 0.036],
          [0.01, 0.036],
          [0.018, 0.031],
          [0.018, 0.028],
          [0.015, 0.027],
        ],
        ["#34325a", "#34325a", "#e8ecf7", "#e8ecf7", "#e8ecf7", face],
        { power: round ? 2 : 6, n: round ? 18 : 16 },
      ),
    );
    icon(made.flat, art, 0.022, light, 0.0165);
    if (second)
      kit.blob(
        made.solid,
        [0.028, 0.028, 0.012],
        [0.009, 0.009, 0.009],
        "#ffd84d",
        2,
        0,
        8,
      );
  }
  // One medal, for the Medals page. Kind is element, class or role. Without a
  // name, its place is empty.
  function build(rank, kind, name = null) {
    const { put, lathe, plate, blob } = pinmonRobot.tools;
    const made = { name: "medal", pivot: [0, 0, 0], parent: null };
    Object.assign(made, { solid: [], flat: [] });
    const face =
      kind === "element" ? pinmonArmor.colors[name]?.[0] : faces[kind];
    medal({ rank, put, lathe, plate, blob }, made, name, face);
    // Large, so its outline looks as thin as on a robot.
    for (const layer of [made.solid, made.flat])
      for (let n = 0; n < layer.length; n++) if (n % 9 < 3) layer[n] *= 6;
    return made;
  }
  function wear(kit) {
    const { size, armor } = kit;
    // Head, right arm, left arm and legs carry one skill each: its icon, and
    // whether it is the second one of a class.
    const skills = armor.skills ?? {};
    const { skull, middle, drop, thigh } = size;
    if (skills.head) {
      const at = kit.onSkull(0.62, 0.74, 1.12);
      device(kit, "deviceHead", "head", at, [-0.62, 0.55, 0], skills.head);
    }
    const wrist = -size.reach * 0.95;
    for (const [end, slot] of [
      ["R", "right"],
      ["L", "left"],
    ])
      if (skills[slot])
        device(
          kit,
          "device" + end,
          "fore" + end + 0,
          [0, wrist * 0.42, 0.068],
          [0, 0, 0],
          skills[slot],
        );
    if (skills.legs)
      for (const [end] of kit.sides)
        device(
          kit,
          "deviceLeg" + end,
          "thigh" + end + 0,
          [0, -thigh * 0.52, 0.045],
          size.splayed ? [0, 0, Math.PI] : [0, 0, 0],
          skills.legs,
        );
  }
  return { wear, build };
})();
