// Builds and moves a robot pinmon in 3D: a skeleton, and armor over it. The
// feet stand at y = 0, z is forward, and one unit is about a grown robot.
const pinmonRobot = (() => {
  const { add, scale, cross, dot, unit } = pinmonMath;
  const { surface, blob, tube, ring, decal, tint } = pinmonBody.shapes;
  // A robot's right is on the left of whoever looks at it.
  const sides = [
    ["R", -1],
    ["L", 1],
  ];
  const glass = "#1b1a35";
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const rgb = (hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  // Turns around z, y then x, like the joints of a body.
  function turned([x, y, z], [a, b, c]) {
    [x, y] = [
      x * Math.cos(c) - y * Math.sin(c),
      x * Math.sin(c) + y * Math.cos(c),
    ];
    [x, z] = [
      x * Math.cos(b) + z * Math.sin(b),
      z * Math.cos(b) - x * Math.sin(b),
    ];
    return [
      x,
      y * Math.cos(a) - z * Math.sin(a),
      y * Math.sin(a) + z * Math.cos(a),
    ];
  }
  // Draws something, then turns it, moves it and mirrors it if side is -1.
  function put(out, at, turn, make, side = 1) {
    const made = [];
    make(made);
    const start = out.length;
    for (let i = 0; i < made.length; i += 9) {
      const p = add(turned(made.slice(i, i + 3), turn), at),
        n = turned(made.slice(i + 3, i + 6), turn);
      out.push(p[0] * side, p[1], p[2], n[0] * side, n[1], n[2]);
      out.push(made[i + 6], made[i + 7], made[i + 8]);
    }
    // A mirror turns triangles inside out.
    if (side < 0)
      for (let i = start; i < out.length; i += 27)
        for (let k = 0; k < 9; k++)
          [out[i + k], out[i + 9 + k]] = [out[i + 9 + k], out[i + k]];
  }
  function face(out, a, b, c, normals, color) {
    const flat = cross(add(b, a, -1), add(c, a, -1));
    if (Math.hypot(...flat) < 1e-9) return;
    let list = [a, b, c].map((p, i) => [p, normals[i]]);
    if (dot(flat, add(add(normals[0], normals[1]), normals[2])) < 0)
      list = [list[0], list[2], list[1]];
    for (const [p, n] of list) out.push(...p, ...n, ...color);
  }
  // A shape turned on a lathe, from the bottom up. Each step is
  // [y, width, depth, x, z], round when power is 2 and boxy as it grows.
  // Edges between steps stay sharp, like metal.
  function lathe(out, steps, color, { power = 2, n = 16 } = {}) {
    const full = steps.map(([y, w, d = w, x = 0, z = 0]) => [y, w, d, x, z]);
    const close = ([y, , , x, z]) => [y, 0, 0, x, z];
    if (full[0][1]) full.unshift(close(full[0]));
    if (full.at(-1)[1]) full.push(close(full.at(-1)));
    const rim = Array.from({ length: n + 1 }, (_, i) => {
      const a = ((i + 0.5) / n) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      const k = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power);
      const e = power - 1;
      return [
        c * k,
        s * k,
        Math.sign(c) * Math.abs(c * k) ** e,
        Math.sign(s) * Math.abs(s * k) ** e,
      ];
    });
    for (let j = 1; j < full.length; j++) {
      const [y0, w0, d0, x0, z0] = full[j - 1],
        [y1, w1, d1, x1, z1] = full[j];
      const tone = rgb(
        typeof color === "string" ? color : color[(j - 1) % color.length],
      );
      const at = (i, [y, w, d, x, z]) => [
        x + rim[i][0] * w,
        y,
        z + rim[i][1] * d,
      ];
      const w = Math.max(w0, w1) || 1,
        d = Math.max(d0, d1) || 1;
      const normal = (i) => {
        const [c, s, nx, nz] = rim[i];
        const out = unit([nx / w, 0, nz / d]);
        // How far the wall moves outward as it climbs.
        const grows =
          (x1 - x0 + c * (w1 - w0)) * out[0] +
          (z1 - z0 + s * (d1 - d0)) * out[2];
        return unit([out[0] * (y1 - y0), -grows, out[2] * (y1 - y0)]);
      };
      for (let i = 0; i < n; i++) {
        const a = at(i, full[j - 1]),
          b = at(i + 1, full[j - 1]),
          c = at(i + 1, full[j]),
          e = at(i, full[j]);
        const [m, o] = [normal(i), normal(i + 1)];
        face(out, a, b, c, [m, o, o], tone);
        face(out, a, c, e, [m, o, m], tone);
      }
    }
  }
  // A plate cut from an outline in x and y. The edge is a little thinner, so
  // it catches the light.
  function plate(out, outline, thick, color, edge = color, inset = 0.8) {
    const middle = scale(
      outline.reduce((sum, [x, y]) => add(sum, [x, y, 0]), [0, 0, 0]),
      1 / outline.length,
    );
    for (const s of [1, -1]) {
      const inner = outline.map(([x, y]) => [
        mix(middle[0], x, inset),
        mix(middle[1], y, inset),
        (s * thick) / 2,
      ]);
      const outer = outline.map(([x, y]) => [x, y, (s * thick) / 5]);
      for (let i = 0; i < outline.length; i++) {
        const j = (i + 1) % outline.length;
        const center = [middle[0], middle[1], (s * thick) / 2];
        const up = [0, 0, s];
        face(out, center, inner[i], inner[j], [up, up, up], rgb(color));
        const flat = (a, b, c) => {
          let n = unit(cross(add(b, a, -1), add(c, a, -1)));
          if (dot(n, add(a, [middle[0], middle[1], 0], -1)) < 0)
            n = scale(n, -1);
          face(out, a, b, c, [n, n, n], rgb(edge));
        };
        flat(inner[i], outer[i], outer[j]);
        flat(inner[i], outer[j], inner[j]);
        if (s < 0) continue;
        const back = (p) => [p[0], p[1], -thick / 5];
        flat(outer[i], back(outer[i]), back(outer[j]));
        flat(outer[i], back(outer[j]), outer[j]);
      }
    }
  }
  const tools = {
    ...{ add, scale, unit, mix, smooth, surface, blob, tube, ring },
    ...{ decal, tint, put, lathe, plate, sides, glass },
  };

  // Half the width of the chest and waist, half the depth, and how boxy.
  const builds = {
    standard: [0.155, 0.095, 0.115, 3],
    slim: [0.128, 0.072, 0.1, 2.6],
    broad: [0.19, 0.115, 0.125, 3.4],
    wedge: [0.195, 0.066, 0.12, 4],
    barrel: [0.172, 0.158, 0.15, 2.2],
    block: [0.172, 0.15, 0.13, 6],
  };
  // Half the width, height and depth of each head, how boxy and how narrow
  // at the top.
  const heads = {
    round: [0.2, 0.172, 0.18, 2.3, 0],
    square: [0.186, 0.155, 0.165, 5, 0],
    dome: [0.2, 0.175, 0.18, 2.7, 0.16],
    wedge: [0.196, 0.165, 0.17, 3.4, -0.13],
    wide: [0.228, 0.145, 0.17, 3, 0],
    tall: [0.172, 0.2, 0.17, 3, 0.04],
  };
  // How far each pair of arms leans from hanging down.
  const fans = { 1: [0.26], 2: [0.26, 1.84], 3: [0.22, 1.36, 2.14] };
  // The way each leg faces, from the front.
  const stances = { 1: [0], 2: [0.72, 2.42], 3: [0.52, 1.57, 2.62] };

  function build(rank, genes, armor = {}) {
    const parts = [];
    const part = (name, pivot, parent = null, rest) => {
      const made = { name, pivot, parent, rest, solid: [], flat: [] };
      parts.push(made);
      return made;
    };
    const { shell, frame, light } = genes;
    const pale = tint(shell, "#ffffff", 0.45),
      steel = tint(frame, "#ffffff", 0.28);
    const tall = genes.height / 9;
    const pairs = genes.legs / 2,
      splayed = pairs > 1;
    const [chest, waist, depth, power] = builds[genes.build];
    const kit = { ...tools, part, parts, rank, genes, armor };
    const joint = (out, r) => {
      blob(out, [0, 0, 0], [r, r, r], frame, 2, 0, 12);
    };

    // Legs. Two stand straight, and more stand around the body like a crab.
    const long = mix(0.2, 0.36, tall) * (splayed ? 0.92 : 1),
      ankle = 0.055;
    const thigh = splayed ? 0.17 : long * 0.45;
    const lean = splayed ? -(Math.PI / 2 + 0.04) : 0;
    const drop = splayed ? long + 0.05 : long * 0.55;
    const tilt = splayed ? -0.16 : 0;
    const hips = ankle + drop * Math.cos(tilt) + thigh * Math.cos(lean);
    const base = part("hips", [0, hips, 0]);
    const girdle = splayed ? 0.115 : Math.max(0.085, waist * 0.9);
    lathe(
      base.solid,
      splayed
        ? [
            [-0.05, 0.07],
            [-0.02, girdle],
            [0.03, girdle],
            [0.055, 0.08],
          ]
        : [
            [-0.045, 0.045, 0.05],
            [-0.01, girdle, 0.075],
            [0.035, girdle * 0.9, 0.075],
          ],
      [frame, shell, steel],
      { power: 3 },
    );
    const stance = Math.max(0.093, waist * 0.78);
    for (let i = 0; i < pairs; i++)
      for (const [end, side] of sides) {
        const face = stances[pairs][i];
        const leg = part(
          "leg" + end + i,
          splayed
            ? [side * Math.sin(face) * 0.1, 0.005, Math.cos(face) * 0.1]
            : [side * stance, -0.01, 0],
          "hips",
          [0, side * (splayed ? face : 0.1), 0],
        );
        joint(leg.solid, 0.044);
        const upper = part("thigh" + end + i, [0, 0, 0], leg.name, [
          lean,
          0,
          0,
        ]);
        lathe(
          upper.solid,
          [
            [-thigh, 0.03],
            [-thigh * 0.75, 0.037],
            [-thigh * 0.2, 0.041],
            [0, 0.03],
          ],
          [steel, shell, steel],
          { n: 12 },
        );
        const shin = part("shin" + end + i, [0, -thigh, 0], upper.name, [
          tilt - lean,
          0,
          0,
        ]);
        joint(shin.solid, 0.042);
        lathe(
          shin.solid,
          [
            [-drop, 0.032],
            [-drop * 0.62, 0.046],
            [-drop * 0.2, 0.04],
            [-0.01, 0.028],
          ],
          [steel, shell, shell, steel],
          { n: 12 },
        );
        const foot = part("foot" + end + i, [0, -drop, 0], shin.name, [
          -tilt,
          0,
          0,
        ]);
        joint(foot.solid, 0.034);
        lathe(
          foot.solid,
          [
            [-ankle, 0.05, 0.075, 0, 0.022],
            [-0.03, 0.05, 0.075, 0, 0.022],
            [0.005, 0.034, 0.045, 0, 0.006],
          ],
          [frame, frame, shell, shell],
          { power: 3.4 },
        );
      }

    // The torso narrows at the waist, and the chest is flat.
    const high = mix(0.235, 0.3, tall);
    // More legs carry the body higher, out of the way of the arms.
    const torso = part("torso", [0, hips + (splayed ? 0.115 : 0.03), 0]);
    if (splayed)
      lathe(
        torso.solid,
        [
          [-0.09, 0.05],
          [0, 0.05],
        ],
        steel,
        { n: 12 },
      );
    lathe(
      torso.solid,
      [
        [-0.005, waist * 0.72, depth * 0.62],
        [0.035, waist * 0.72, depth * 0.62],
      ],
      frame,
      { power: 2.4 },
    );
    lathe(
      torso.solid,
      [
        [0.03, waist * 0.82, depth * 0.7],
        [0.055, waist, depth * 0.86],
        [high * 0.55, chest * 0.96, depth],
        [high - 0.035, chest, depth * 0.94],
        [high, chest * 0.72, depth * 0.62],
      ],
      [steel, shell, shell, shell, steel],
      { power, n: 24 },
    );
    // Neck and head.
    lathe(
      torso.solid,
      [
        [high - 0.01, 0.055],
        [high + 0.035, 0.048],
      ],
      frame,
      { n: 12 },
    );
    const big = mix(1.1, 0.94, tall);
    const [hw, hh, hd, boxy, taper] = heads[genes.head];
    const skull = [hw * big, hh * big, hd * big];
    const middle = skull[1] * 0.93;
    const head = part("head", [0, high + 0.028, 0], "torso");
    const center = [0, middle, 0];
    blob(head.solid, center, skull, shell, boxy, taper, 28);
    // Discs where ears would be.
    for (const [, side] of sides)
      put(
        head.solid,
        [skull[0] * 0.95, middle - 0.012, -0.005],
        [0, 0, -Math.PI / 2],
        (out) =>
          lathe(
            out,
            [
              [-0.02, 0.055],
              [0.014, 0.055],
              [0.02, 0.036],
              [0.032, 0.03],
            ],
            [steel, steel, frame, light],
          ),
        side,
      );
    const onFace = (out, at, size, color, options = {}) =>
      put(out, center, [0, 0, 0], (made) =>
        decal(made, skull, boxy, at, size, color, { taper, ...options }),
      );
    const low = -skull[1] * 0.12;
    onFace(head.solid, [0, low], [skull[0] * 0.79, skull[1] * 0.56], frame, {
      round: 4.5,
      lift: 0.005,
    });
    onFace(head.solid, [0, low], [skull[0] * 0.72, skull[1] * 0.47], glass, {
      round: 4.5,
      lift: 0.01,
    });
    // The eyes close toward their own middle.
    const look = middle + low + skull[1] * 0.02;
    const eyes = part("eyes", [0, look, 0], "head");
    const eye = (x, w, h, options) =>
      put(eyes.flat, [0, middle - look, 0], [0, 0, 0], (out) =>
        decal(out, skull, boxy, [x, look - middle], [w, h], light, {
          ...{ taper, lift: 0.015 },
          ...options,
        }),
      );
    const apart = skull[0] * 0.36;
    if (genes.eyes === "visor")
      eye(0, skull[0] * 0.56, skull[1] * 0.15, { round: 5 });
    else if (genes.eyes === "single")
      eye(0, skull[1] * 0.27, skull[1] * 0.27, {});
    else
      for (const [, side] of sides) {
        const [w, h, options] = {
          round: [0.17, 0.2, {}],
          tall: [0.115, 0.29, { round: 3 }],
          square: [0.16, 0.17, { round: 6 }],
          slits: [0.2, 0.1, { round: 3, angle: side * 0.32 }],
        }[genes.eyes];
        eye(side * apart, skull[1] * w, skull[1] * h, options);
      }

    // Arms fan out from the shoulders, so extra pairs never touch.
    const reach = mix(0.122, 0.15, tall);
    const fan = fans[genes.arms / 2];
    for (const [i, angle] of fan.entries())
      for (const [end, side] of sides) {
        const arm = part(
          "arm" + end + i,
          [side * Math.max(0.172, chest + 0.034), high - 0.068, i * -0.07],
          "torso",
          [0, 0, side * angle],
        );
        joint(arm.solid, i ? 0.044 : 0.052);
        lathe(
          arm.solid,
          [
            [-reach, 0.026],
            [-reach * 0.35, 0.034],
            [-0.02, 0.034],
          ],
          [steel, shell],
          { n: 12 },
        );
        const fore = part(
          "fore" + end + i,
          [0, -reach, 0],
          arm.name,
          // Raised arms bend up, and the others forward.
          i
            ? [0, 0, side * (i === 1 && fan.length === 3 ? 0.25 : 0.62)]
            : [splayed ? -1.4 : -0.4, 0, side * -0.12],
        );
        joint(fore.solid, 0.036);
        lathe(
          fore.solid,
          [
            [-reach * 0.95, 0.034],
            [-reach * 0.75, 0.042],
            [-reach * 0.2, 0.034],
            [0, 0.026],
          ],
          [steel, shell, shell, steel],
          { n: 12 },
        );
        // A fist with a thumb.
        const fist = -reach * 0.95 - 0.032;
        blob(fore.solid, [0, fist, 0], [0.04, 0.043, 0.044], frame, 3.5, 0, 14);
        blob(
          fore.solid,
          [side * -0.026, fist + 0.012, 0.032],
          [0.016, 0.026, 0.016],
          steel,
          2.5,
          0,
          8,
        );
      }

    kit.size = {
      ...{ chest, waist, depth, power, high, reach, drop, ankle, thigh },
      ...{ skull, boxy, taper, middle, splayed, pairs, big },
    };
    // A place on the skull: how far around from the front, and how far down.
    kit.onSkull = (around, down, grow) => {
      const d = [
        Math.sin(around) * Math.sin(down),
        Math.cos(down),
        Math.cos(around) * Math.sin(down),
      ];
      const far =
        grow * d.reduce((t, w) => t + Math.abs(w) ** boxy, 0) ** (-1 / boxy);
      const wide = 1 - taper * d[1] * far;
      return [
        skull[0] * d[0] * far * wide,
        middle + skull[1] * d[1] * far,
        skull[2] * d[2] * far * wide,
      ];
    };
    if (rank > 0) pinmonArmor.wear(kit);
    pinmonMedals.wear(kit);

    // The whole robot also grows with its height.
    const grown = mix(0.84, 1.14, tall);
    for (const made of parts) {
      made.pivot = scale(made.pivot, grown);
      for (const data of [made.solid, made.flat])
        for (let i = 0; i < data.length; i++) if (i % 9 < 3) data[i] *= grown;
    }
    return parts;
  }

  // Robots move in small, quick steps that stop for a moment.
  const servo = (x) => {
    const s = Math.sin(x);
    return Math.sign(s) * Math.abs(s) ** 0.6;
  };
  function pose(genes, time, walking, calm) {
    if (calm) return {};
    const t = time / 1000,
      s = Math.sin;
    const pairs = genes.legs / 2,
      splayed = pairs > 1;
    const w = t * (splayed ? 11 : 9.5) * (1.12 - genes.height * 0.03);
    const breath = s(t * 2.2);
    const angles = {
      torso: { move: [0, breath * 0.005, 0], turn: [0, 0, 0] },
      head: {
        move: [0, breath * 0.004, 0],
        turn: [0, servo(t * 0.7) * 0.12, 0],
      },
      eyes: { size: [1, t % 3.7 < 0.13 ? 0.1 : 1, 1] },
      ring: { turn: [0, 0, t * 0.5] },
      orbit: { turn: [0, t * 1.1, 0] },
      spin: { turn: [0, t * (walking ? 6 : 1.5), 0] },
    };
    if (walking) {
      angles.root = {
        move: [0, Math.abs(Math.cos(w)) * (splayed ? 0.012 : 0.035), 0],
        turn: [splayed ? 0.02 : 0.06, 0, s(w) * (splayed ? 0.012 : 0.03)],
      };
      angles.torso.turn = [0, s(w) * (splayed ? 0.03 : 0.09), 0];
      angles.head.turn = [0, -s(w) * 0.06, 0];
      for (let i = 0; i < pairs; i++)
        for (const [end, side] of sides) {
          // Neighbours alternate, so some feet are always on the ground.
          const phase = w + (side > 0 !== !!(i % 2) ? Math.PI : 0),
            swing = s(phase),
            up = Math.max(0, Math.cos(phase));
          if (splayed) {
            angles["leg" + end + i] = {
              turn: [-up * 0.13, side * -swing * 0.2, 0],
            };
            angles["shin" + end + i] = { turn: [up * 0.12, 0, 0] };
            continue;
          }
          const step = 0.62 - genes.height * 0.012;
          angles["leg" + end + i] = { turn: [-swing * step, 0, 0] };
          angles["shin" + end + i] = { turn: [up * 0.85, 0, 0] };
          angles["foot" + end + i] = {
            turn: [(swing * step - up * 0.85) * 0.75, 0, 0],
          };
        }
    }
    for (let i = 0; i < genes.arms / 2; i++)
      for (const [end, side] of sides) {
        const swing = walking ? s(w + (side > 0 ? 0 : Math.PI)) : 0;
        angles["arm" + end + i] = {
          turn: [
            i ? 0 : swing * (splayed ? 0.25 : 0.5),
            0,
            side * (i ? s(t * 1.8 + i) * 0.04 : 0.02 + breath * 0.015),
          ],
        };
        angles["fore" + end + i] = {
          turn: [
            i ? 0 : (walking && !splayed ? -0.35 : 0) + swing * 0.15,
            0,
            i ? side * s(t * 1.8 + i + 1) * 0.05 : 0,
          ],
        };
      }
    return angles;
  }
  return { build, pose, tools };
})();
