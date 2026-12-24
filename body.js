// The solid shapes that robots are made of, and the joints that hold their
// parts together.
const pinmonBody = (() => {
  const { add, scale, dot, cross, unit, multiply } = pinmonMath;
  const rgb = (hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const tint = (hex, other, k) => {
    const a = rgb(hex),
      b = rgb(other);
    return (
      "#" +
      a
        .map((v, i) =>
          Math.round((v + (b[i] - v) * k) * 255)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  };

  // Every shape is a surface fn(u, v) with smooth normals. Center tells
  // which side is outside.
  function surface(out, fn, nu, nv, color, center) {
    const e = 1e-3;
    const paint = typeof color === "function" ? color : () => color;
    const points = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = fn(u, v);
        const outward = add(
          p,
          typeof center === "function" ? center(v) : center,
          -1,
        );
        let n = cross(
          add(fn(u + e, v), fn(u - e, v), -1),
          add(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e)), -1),
        );
        if (Math.hypot(...n) < 1e-9) n = outward;
        n = unit(n);
        if (dot(n, outward) < 0) n = scale(n, -1);
        points.push({ p, n });
      }
    const at = (i, j) => points[j * (nu + 1) + i];
    const triangle = (a, b, c, tone) => {
      const face = cross(add(b.p, a.p, -1), add(c.p, a.p, -1));
      if (Math.hypot(...face) < 1e-10) return;
      // Consistent winding lets the renderer draw the ink outline.
      if (dot(face, add(add(a.n, b.n), c.n)) < 0) [b, c] = [c, b];
      for (const { p, n } of [a, b, c]) out.push(...p, ...n, ...tone);
    };
    for (let j = 0; j < nv; j++) {
      const tone = rgb(paint((j + 0.5) / nv));
      for (let i = 0; i < nu; i++) {
        triangle(at(i, j), at(i + 1, j), at(i + 1, j + 1), tone);
        triangle(at(i, j), at(i + 1, j + 1), at(i, j + 1), tone);
      }
    }
  }
  // A ball when power is 2, and closer to a rounded box as it grows.
  function blob(out, c, r, color, power = 2, taper = 0, n = 20) {
    surface(
      out,
      (u, v) => {
        const a = u * Math.PI * 2,
          b = v * Math.PI;
        const d = [
          Math.cos(a) * Math.sin(b),
          Math.cos(b),
          Math.sin(a) * Math.sin(b),
        ];
        const k =
          d.reduce((t, w) => t + Math.abs(w) ** power, 0) ** (-1 / power);
        const wide = 1 - taper * d[1] * k;
        return [
          c[0] + r[0] * d[0] * k * wide,
          c[1] + r[1] * d[1] * k,
          c[2] + r[2] * d[2] * k * wide,
        ];
      },
      n,
      n / 2 + 2,
      color,
      c,
    );
  }
  // A limb, ribbon or blade along a path. Flat squeezes one direction, and
  // may change along the path.
  function tube(out, path, radius, color, flat = 1, side = [1, 0, 0], n = 10) {
    const frame = (v) => {
      const t = unit(
        add(path(Math.min(1, v + 0.01)), path(Math.max(0, v - 0.01)), -1),
      );
      const b = unit(add(side, t, -dot(side, t)));
      return [b, cross(t, b)];
    };
    surface(
      out,
      (u, v) => {
        const a = u * Math.PI * 2,
          [b, c] = frame(v),
          r = radius(v);
        return add(
          add(path(v), b, Math.cos(a) * r),
          c,
          Math.sin(a) * r * (flat.call ? flat(v) : flat),
        );
      },
      12,
      n,
      color,
      path,
    );
  }
  function ring(out, c, [rx, rz], thick, color, n = 28) {
    const middle = (u) => [
      c[0] + Math.cos(u * Math.PI * 2) * rx,
      c[1],
      c[2] + Math.sin(u * Math.PI * 2) * rz,
    ];
    // u runs around the tube and v around the ring.
    surface(
      out,
      (u, v) => {
        const a = u * Math.PI * 2,
          o = [Math.cos(v * Math.PI * 2), 0, Math.sin(v * Math.PI * 2)];
        return add(
          add(middle(v), o, Math.cos(a) * thick),
          [0, 1, 0],
          Math.sin(a) * thick,
        );
      },
      8,
      n,
      color,
      middle,
    );
  }
  // Paint laid over a rounded box: visor, eyes, belly and markings. Side -1
  // puts it on the back.
  function decal(out, r, power, [x, y], [w, h], color, options = {}) {
    const {
      lift = 0.006,
      round = 2,
      angle = 0,
      side = 1,
      fine = 1,
      taper = 0,
    } = options;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    // Follow the same taper as the shape underneath.
    const on = (px, py) => {
      const wide = 1 - (taper * py) / r[1];
      const left =
        1 - Math.abs(px / r[0] / wide) ** power - Math.abs(py / r[1]) ** power;
      return [
        px,
        py,
        side * wide * r[2] * Math.max(0.0001, left) ** (1 / power),
      ];
    };
    surface(
      out,
      (u, v) => {
        const a = u * Math.PI * 2,
          d = [Math.cos(a), Math.sin(a)];
        const k =
          v *
          (Math.abs(d[0]) ** round + Math.abs(d[1]) ** round) ** (-1 / round);
        const px = d[0] * k * w,
          py = d[1] * k * h;
        const p = on(x + px * c - py * s, y + px * s + py * c);
        // Edges sink into the surface, so the paint looks inlaid.
        return add(
          p,
          unit(p.map((q, i) => q / r[i] ** 2)),
          lift * (1.35 - v ** 6),
        );
      },
      Math.round(20 * fine),
      Math.round(3 * fine),
      color,
      [0, 0, 0],
    );
  }

  // Move to the joint, turn around z, y then x, and resize.
  function joint(
    [px, py, pz],
    { move = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] } = {},
  ) {
    const [a, b, c] = turn.map(Math.cos),
      [i, j, k] = turn.map(Math.sin);
    const x = [b * c, b * k, -j],
      y = [i * j * c - a * k, i * j * k + a * c, i * b],
      z = [a * j * c + i * k, a * j * k - i * c, a * b];
    return [
      ...scale(x, size[0]),
      0,
      ...scale(y, size[1]),
      0,
      ...scale(z, size[2]),
      0,
      px + move[0],
      py + move[1],
      pz + move[2],
      1,
    ];
  }
  // A matrix for every part, in the order that build returned them. A part
  // may rest at an angle, and its pose turns it from there.
  function arrange(parts, root, angles) {
    const base = multiply(root, joint([0, 0, 0], angles.root));
    const placed = {};
    return parts.map(({ name, pivot, parent, rest }) => {
      const above = parent ? placed[parent] : base;
      const own = rest
        ? multiply(joint(pivot, { turn: rest }), joint([0, 0, 0], angles[name]))
        : joint(pivot, angles[name]);
      return (placed[name] = multiply(above, own));
    });
  }
  const shapes = { surface, blob, tube, ring, decal, tint };
  return { arrange, shapes };
})();
