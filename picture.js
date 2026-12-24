// Pictures of a pinmon, for menus, flat games and README cards.
// A small software renderer draws the 3D body on a pixel grid, so a picture
// is the same everywhere and needs no graphics card, not even in the server.
const pinmonPicture = (() => {
  const { unit, dot, cross } = pinmonMath;
  // Games show the picture on a 48px grid, so every pixel is half of theirs.
  const size = 96,
    ground = 84;
  const ink = "#191835";
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  // Each view is the directions to the right, up and toward the viewer. The
  // menus turn pinmon a little, and the flat games see it from the front.
  const facing = (toward) => {
    const back = unit(toward),
      right = unit(cross([0, 1, 0], back));
    return [right, cross(back, right), back];
  };
  const views = {
    turned: facing([0.58, 0.3, 0.82]),
    front: facing([0, 0.16, 1]),
    medal: facing([0.3, 0.14, 1]),
  };
  const sun = unit([-0.15, 0.85, 0.75]);

  function angles(genes, pose) {
    if (pose === "blink") return { eyes: { size: [1, 0.12, 1] } };
    if (pose === "breathe")
      return {
        torso: { size: [1.02, 1.03, 1.03] },
        head: { move: [0, 0.014, 0] },
      };
    if (pose === "land") return { root: { size: [1.07, 0.88, 1.07] } };
    if (pose === "jump" || pose === "fall") {
      // Mid-step, the limbs are spread.
      const moving = pinmonRobot.pose(genes, 170, true, false);
      return {
        ...moving,
        root: {
          size: pose === "jump" ? [0.97, 1.05, 0.97] : [1.02, 0.98, 1.02],
        },
      };
    }
    return {};
  }
  // Three corners per triangle, as seen by the viewer: x to the right, y up,
  // z closer, then how much light falls there.
  function look(parts, joints, view) {
    return pinmonBody.arrange(parts, identity, joints).map((m, i) => {
      const { solid, flat } = parts[i];
      const axis = [m.slice(0, 3), m.slice(4, 7), m.slice(8, 11)],
        origin = m.slice(12, 15);
      const rows = views[view].map((to) => [
        ...axis.map((v) => dot(v, to)),
        dot(origin, to),
      ]);
      const lit = axis.map((v) => dot(v, sun));
      const see = (data) => {
        const count = data.length / 9,
          out = new Float64Array(count * 4);
        for (let n = 0; n < count; n++) {
          const k = n * 9;
          for (let c = 0; c < 3; c++) {
            const [x, y, z, w] = rows[c];
            out[n * 4 + c] =
              x * data[k] + y * data[k + 1] + z * data[k + 2] + w;
          }
          out[n * 4 + 3] =
            lit[0] * data[k + 3] + lit[1] * data[k + 4] + lit[2] * data[k + 5];
        }
        return out;
      };
      return [
        { data: solid, seen: see(solid), plain: false },
        { data: flat, seen: see(flat), plain: true },
      ];
    });
  }
  // Scale and position come from the body at rest, so poses do not jitter.
  function frame(shapes, view) {
    let left = Infinity,
      low = Infinity,
      end = -Infinity,
      high = -Infinity;
    for (const { seen } of shapes.flat())
      for (let k = 0; k < seen.length; k += 4) {
        left = Math.min(left, seen[k]);
        end = Math.max(end, seen[k]);
        low = Math.min(low, seen[k + 1]);
        high = Math.max(high, seen[k + 1]);
      }
    // From the front, the body stays in the middle whatever floats beside it.
    if (view === "front") left = -(end = Math.max(end, -left));
    // Small bodies look small, but never too small for the menus.
    const fit = Math.min(88 / (end - left), 78 / (high - low));
    return {
      scale: Math.min(fit, 0.62 * fit + 22),
      middle: (left + end) / 2,
      low,
    };
  }
  // Building takes longest, so the poses of one pinmon share its body.
  let last = {};
  function model(rank, genes, armor, view) {
    const key = JSON.stringify([rank, genes, armor, view]);
    if (last.key !== key) {
      const parts = pinmonRobot.build(rank, genes, armor);
      const rest = look(parts, {}, view);
      last = { key, parts, rest, fit: frame(rest, view) };
    }
    return last;
  }
  const hex = (color) =>
    "#" +
    color
      .map((v) =>
        Math.round(Math.max(0, Math.min(1, v)) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  // Three flat tones keep it close to the hand-made pixel art.
  function shade(color, tone, plain) {
    if (plain) return hex(color);
    if (tone > 0.8) return hex(color.map((v) => v + (1 - v) * 0.28));
    if (tone > 0.12) return hex(color);
    return hex(color.map((v, i) => v * 0.68 + [0.03, 0.02, 0.08][i]));
  }
  function draw(rank, genes, armor = {}, pose = "idle", view = "turned") {
    const { parts, rest, fit } = model(rank, genes, armor, view);
    return raster(
      pose === "idle" ? rest : look(parts, angles(genes, pose), view),
      fit,
    );
  }
  function raster(shapes, { scale, middle, low }) {
    const depth = new Float64Array(size * size).fill(-Infinity),
      owner = new Int32Array(size * size).fill(-1),
      grid = Array.from({ length: size }, () => Array(size).fill(null));
    for (const [part, layers] of shapes.entries())
      for (const { data, seen, plain } of layers)
        for (let k = 0, n = 0; k < seen.length; k += 12, n += 27) {
          const ax = size / 2 + (seen[k] - middle) * scale,
            ay = ground - (seen[k + 1] - low) * scale,
            bx = size / 2 + (seen[k + 4] - middle) * scale,
            by = ground - (seen[k + 5] - low) * scale,
            cx = size / 2 + (seen[k + 8] - middle) * scale,
            cy = ground - (seen[k + 9] - low) * scale;
          const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
          if (Math.abs(area) < 1e-9) continue;
          // A pixel takes the color of whatever covers its center.
          const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
            x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)),
            y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
            y1 = Math.min(size - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) {
              const px = x + 0.5,
                py = y + 0.5;
              const u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area,
                v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area,
                w = 1 - u - v;
              if (u < 0 || v < 0 || w < 0) continue;
              const z = u * seen[k + 2] + v * seen[k + 6] + w * seen[k + 10],
                at = y * size + x;
              if (z <= depth[at]) continue;
              depth[at] = z;
              owner[at] = part;
              const color = [6, 7, 8].map(
                (c) => (data[n + c] + data[n + 9 + c] + data[n + 18 + c]) / 3,
              );
              grid[y][x] = shade(
                color,
                u * seen[k + 3] + v * seen[k + 7] + w * seen[k + 11],
                plain,
              );
            }
        }
    // Ink goes around the body, and where one part passes in front of
    // another.
    const lines = [];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const at = y * size + x;
        for (const [i, j] of [
          [x, y - 1],
          [x, y + 1],
          [x - 1, y],
          [x + 1, y],
        ]) {
          if (i < 0 || j < 0 || i >= size || j >= size) continue;
          const next = j * size + i;
          if (
            owner[next] >= 0 &&
            (owner[at] < 0 ||
              (owner[at] !== owner[next] && depth[next] - depth[at] > 0.09))
          ) {
            lines.push([x, y]);
            break;
          }
        }
      }
    for (const [x, y] of lines) grid[y][x] = ink;
    return grid;
  }
  // The menus repeat a few poses, and public cards are often asked for again.
  const made = new Map();
  const kept =
    (kind, trace) =>
    (...args) => {
      const key = kind + JSON.stringify(args);
      const picture = made.get(key) ?? paths(trace(...args));
      made.delete(key);
      made.set(key, picture);
      if (made.size > 120) made.delete(made.keys().next().value);
      return picture;
    };
  const svg = kept("pinmon", draw);
  // Every medal has the same size, in the middle of its picture.
  const medal = kept("medal", (rank, kind, name) =>
    raster(look([pinmonMedals.build(rank, kind, name)], {}, "medal"), {
      ...{ scale: 145, middle: 0, low: (size / 2 - ground) / 145 },
    }),
  );
  // One armor piece by itself, or only its shape. Pairs show one side, and
  // boots both.
  const shown = {
    ...{ head: /^helmet$/, chest: /^chest$/, back: /^back$/ },
    ...{ shoulders: /^shoulderR$/, forearms: /^guardR0$/ },
    ...{ right: /^guardR0$/, left: /^guardL0$/, legs: /^(greave|boot)/ },
  };
  const stand = pinmonSkeleton.create(
    { id: 0, created: 0 },
    { legs: 2, arms: 2, height: 5, build: "standard", head: "round" },
  );
  const piece = kept("piece", (place, kind, element, shape = false) => {
    // The back shows from Diamond, and everything else from Platinum.
    const parts = pinmonRobot.build(place === "back" ? 5 : 4, stand, {
      element,
      wears: { [place]: kind },
    });
    const seen = look(parts, {}, "turned").filter((_, i) =>
      shown[place].test(parts[i].name),
    );
    // In the middle of its picture.
    const span = (axis) => {
      let least = Infinity,
        most = -Infinity;
      for (const { seen: spots } of seen.flat())
        for (let k = axis; k < spots.length; k += 4) {
          least = Math.min(least, spots[k]);
          most = Math.max(most, spots[k]);
        }
      return [(least + most) / 2, most - least];
    };
    const [middle, wide] = span(0),
      [center, high] = span(1);
    const scale = 82 / Math.max(wide, high);
    const low = center - (ground - size / 2) / scale;
    const grid = raster(seen, { scale, middle, low });
    return shape
      ? grid.map((row) => row.map((color) => color && "#57548a"))
      : grid;
  });
  function paths(grid) {
    const runs = new Map();
    for (const [y, row] of grid.entries())
      for (let x = 0; x < size;) {
        const color = row[x];
        let end = x + 1;
        while (end < size && row[end] === color) end++;
        if (color)
          runs.set(
            color,
            (runs.get(color) ?? "") + `M${x} ${y}h${end - x}v1H${x}Z`,
          );
        x = end;
      }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
      Array.from(runs, ([color, d]) => `<path fill="${color}" d="${d}"/>`).join(
        "",
      ) +
      "</svg>"
    );
  }
  // A new pinmon waits in a capsule with the colors of its skeleton. Open goes
  // from 0, closed, to 3.
  function capsule({ shell, frame, light }, open = 0) {
    const grid = Array.from({ length: size }, () => Array(size).fill(null));
    const [metal, dark, glow] = [shell, frame, light].map((color) =>
      [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255),
    );
    const wide = 22,
      seam = 56;
    // The lid rises, and light comes out below it.
    const lift = [0, 3, 8, 15][open];
    const row = (y, half, color, light = 0) => {
      for (let x = 0; x < size; x++) {
        const across = (x + 0.5 - size / 2) / half;
        if (Math.abs(across) < 1)
          grid[y][x] = shade(color, 0.55 - across * 0.6 + light, false);
      }
    };
    for (let y = seam - lift; y < seam; y++)
      row(y, wide - 5, y % 3 ? [1, 0.98, 0.86] : glow, 1);
    for (let i = 0; i < 30; i++) {
      const half =
        wide * Math.min(1, Math.sqrt(1 - (1 - i / 22) ** 2 * (i < 22)));
      row(seam - lift - 30 + i, half || 5, i > 25 ? dark : metal);
    }
    for (let i = 0; i < ground - seam; i++)
      row(
        seam + i,
        wide - Math.max(0, i - 20) * 0.9,
        i < 4 || i > 23 ? dark : metal,
      );
    // A window, and eyes that wake up when the lid moves.
    const top = seam - lift - 21;
    for (let y = 0; y < 13; y++)
      for (let x = -13; x < 13; x++) {
        const corner = Math.min(y, 12 - y) + Math.min(x + 13, 12 - x);
        if (corner < 3) continue;
        const eye =
          open > 0 && y > 2 && y < 10 && Math.abs(Math.abs(x + 0.5) - 6) < 2;
        grid[top + y][size / 2 + x] = eye ? hex(glow) : "#1b1a35";
      }
    // A light on the base.
    for (let y = 67; y < 71; y++)
      for (let x = 46; x < 50; x++) grid[y][x] = hex(glow);
    const body = grid.map((line) => line.map(Boolean));
    for (let y = 1; y < size - 1; y++)
      for (let x = 1; x < size - 1; x++)
        if (
          !body[y][x] &&
          (body[y - 1][x] || body[y + 1][x] || body[y][x - 1] || body[y][x + 1])
        )
          grid[y][x] = ink;
    return paths(grid);
  }
  return { draw, svg, medal, piece, capsule, size, ground };
})();
