// Vectors and 4x4 matrices, stored by columns.
const pinmonMath = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  scale: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  unit(a) {
    const length = Math.hypot(...a) || 1;
    return [a[0] / length, a[1] / length, a[2] / length];
  },
  turn(v, axis, angle) {
    const { add, scale, cross, dot } = pinmonMath;
    const c = Math.cos(angle);
    return add(
      add(scale(v, c), cross(axis, v), Math.sin(angle)),
      axis,
      dot(axis, v) * (1 - c),
    );
  },
  // The part of v that runs along the ground at p.
  along: (v, p) => pinmonMath.unit(pinmonMath.add(v, p, -pinmonMath.dot(v, p))),
  angle: (a, b) => Math.acos(Math.max(-1, Math.min(1, pinmonMath.dot(a, b)))),
  multiply(a, b) {
    const out = new Array(16).fill(0);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 4; k++)
          out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return out;
  },
  // Local x is side, y is away from the ground and z is forward.
  place(p, forward, lift = 0, size = 1) {
    const { cross, scale, add } = pinmonMath;
    const x = scale(cross(p, forward), size);
    return [
      ...x,
      0,
      ...scale(p, size),
      0,
      ...scale(forward, size),
      0,
      ...add(p, p, lift),
      1,
    ];
  },
};
