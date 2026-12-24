// The armor that robots wear over their skeleton. Language families give the
// shape of the head, arms and legs, the element gives the color and the
// shoulders, and the rank decides how much of it there is.
const pinmonArmor = (() => {
  // Light armor comes at Iron, shoulders at Gold, the whole set at Platinum,
  // jets at Diamond and the ring at Master.
  const steps = { light: 1, trim: 2, shoulders: 3, full: 4, jets: 5, ring: 6 };
  // Main color, dark color, metal and light.
  const colors = {
    neutral: ["#a9b3c9", "#565f7d", "#e3e8f3", "#fff3b0"],
    earth: ["#8aa446", "#4c5b2b", "#d3a467", "#d8f76f"],
    fire: ["#ef4f30", "#8b2030", "#ffb44c", "#ffe36b"],
    water: ["#2f8cee", "#1c4a9b", "#c2e8ff", "#84f4ff"],
    wind: ["#e6faf3", "#4fae9c", "#a2e5d3", "#c9ffee"],
    spirit: ["#9159e8", "#46298a", "#e4c5ff", "#ffa3f4"],
  };

  // A shell over the skull that leaves the face open. Edge is how far down it
  // reaches in front and at the sides, from the top of the head.
  function shell(kit, out, { front, side, grow = 1.09, peak = 0, blocky = 0 }) {
    const { skull, boxy, taper, middle } = kit.size;
    const power = boxy + blocky;
    const { main, metal } = kit;
    const point = (a, b, k) => {
      const d = [
        Math.sin(a) * Math.sin(b),
        Math.cos(b),
        Math.cos(a) * Math.sin(b),
      ];
      const far =
        k * d.reduce((t, w) => t + Math.abs(w) ** power, 0) ** (-1 / power);
      const wide = 1 - taper * d[1] * far;
      return [
        skull[0] * d[0] * far * wide,
        middle + skull[1] * d[1] * far,
        skull[2] * d[2] * far * wide,
      ];
    };
    const edge = (a) => {
      const off = Math.abs(a);
      const lower = front + peak * Math.max(0, 1 - off / 0.5);
      return kit.mix(lower, side, kit.smooth(0.86, 1.14, off));
    };
    kit.surface(
      out,
      (u, v) => {
        const a = (u * 2 - 1) * Math.PI;
        // The rim turns inward to the skull.
        return point(
          a,
          0.001 + v * edge(a),
          kit.mix(grow, 0.96, kit.smooth(0.93, 1, v)),
        );
      },
      40,
      16,
      (v) => (v > 0.86 && kit.rank >= steps.trim ? metal : main),
      [0, middle, 0],
    );
  }
  // Discs over the ears.
  function pods(kit, out, r, profile, tones, options) {
    const { skull, middle } = kit.size;
    for (const [, side] of kit.sides)
      kit.put(
        out,
        [skull[0] * 1.02, middle - 0.012, -0.005],
        [0, 0, -Math.PI / 2],
        (made) =>
          kit.lathe(
            made,
            profile.map(([y, w]) => [y, w * r]),
            tones,
            options,
          ),
        side,
      );
  }
  const spike = (kit, out, at, turn, long, r, color, side = 1, n = 6) =>
    kit.put(
      out,
      at,
      turn,
      (made) =>
        kit.lathe(
          made,
          [
            [0, r * 0.75],
            [long * 0.3, r],
            [long, 0],
          ],
          color,
          { n },
        ),
      side,
    );

  // Every family has a head, a right arm, a left arm and legs. Arms point
  // down along y from the elbow, and x is the outer side.
  const families = {
    web: {
      name: "Web",
      head(kit, out, full) {
        shell(kit, out, { front: 1.02, side: 2.1, grow: 1.1 });
        pods(
          kit,
          out,
          0.075,
          [
            [-0.02, 1],
            [0.025, 1],
            [0.04, 0.7],
          ],
          [kit.main, kit.metal, kit.glow],
        );
        if (!full) return;
        const { skull, middle } = kit.size;
        for (const [, side] of kit.sides)
          kit.put(
            out,
            [skull[0] * 1.08, middle + 0.03, -0.02],
            [-0.18, 0, -0.32],
            (made) => {
              kit.lathe(
                made,
                [
                  [0, 0.018],
                  [0.05, 0.012],
                  [0.19, 0.008],
                ],
                kit.dark,
                { n: 8 },
              );
              kit.blob(
                made,
                [0, 0.21, 0],
                [0.03, 0.03, 0.03],
                kit.glow,
                2,
                0,
                12,
              );
              kit.ring(
                made,
                [0, 0.13, 0],
                [0.032, 0.032],
                0.008,
                kit.metal,
                14,
              );
            },
            side,
          );
      },
      cuff: [
        [-1.0, 0.075],
        [-0.8, 0.082],
        [-0.3, 0.056],
        [-0.12, 0.05],
      ],
      right(kit, out, wrist) {
        // A signal that leaves the hand in rings.
        kit.lathe(
          out,
          [
            [wrist - 0.06, 0.05],
            [wrist, 0.068],
          ],
          kit.dark,
        );
        kit.blob(
          out,
          [0, wrist - 0.075, 0],
          [0.042, 0.034, 0.042],
          kit.glow,
          2,
          0,
          14,
        );
        for (const [i, r] of [0.088, 0.07, 0.05].entries())
          kit.ring(
            out,
            [0, wrist - 0.045 - i * 0.045, 0],
            [r, r],
            0.011,
            i % 2 ? kit.metal : kit.main,
            18,
          );
      },
      left(kit, out, wrist) {
        kit.put(out, [0.075, wrist * 0.62, 0], [0, 0, -Math.PI / 2], (made) =>
          kit.lathe(
            made,
            [
              [-0.015, 0.09],
              [0.006, 0.125],
              [0.02, 0.118],
              [0.028, 0.08],
              [0.04, 0.074],
              [0.052, 0.035],
              [0.062, 0.03],
            ],
            [
              kit.dark,
              kit.metal,
              kit.main,
              kit.metal,
              kit.main,
              kit.dark,
              kit.glow,
            ],
            { n: 22 },
          ),
        );
      },
      shin: [
        [0, 0.074],
        [0.3, 0.07],
        [0.72, 0.048],
      ],
      boot: { wide: 0.08, long: 0.108, high: 0.06, power: 2.4 },
      leg(kit, out, drop) {
        kit.ring(
          out,
          [0, -drop * 0.86, 0],
          [0.074, 0.074],
          0.014,
          kit.metal,
          18,
        );
      },
    },
    scripting: {
      name: "Scripting",
      head(kit, out, full) {
        shell(kit, out, { front: 0.92, side: 1.95, grow: 1.07, peak: 0.24 });
        const { skull, middle } = kit.size;
        pods(
          kit,
          out,
          0.06,
          [
            [-0.02, 1],
            [0.022, 0.8],
          ],
          [kit.metal, kit.dark],
        );
        if (!full) return;
        // Fins swept back by the wind.
        for (const [, side] of kit.sides)
          for (const [i, k] of [1, 0.68].entries())
            kit.put(
              out,
              [skull[0] * 1.08, middle + 0.035 - i * 0.055, -0.01],
              [0, -Math.PI / 2 - 0.42, 0],
              (made) =>
                kit.plate(
                  made,
                  [
                    [-0.05, -0.02],
                    [0.02, -0.035],
                    [0.23, 0.13],
                    [0.02, 0.045],
                    [-0.04, 0.03],
                  ].map(([x, y]) => [-x * k, y * k]),
                  0.03,
                  i ? kit.metal : kit.main,
                  kit.dark,
                ),
              side,
            );
      },
      cuff: [
        [-1.0, 0.052],
        [-0.78, 0.066],
        [-0.3, 0.052],
        [-0.1, 0.044],
      ],
      right(kit, out, wrist) {
        // A blade along the arm.
        kit.put(out, [0.062, wrist, 0], [0, Math.PI / 2, 0], (made) => {
          kit.plate(
            made,
            [
              [-0.028, 0.08],
              [0.028, 0.08],
              [0.036, -0.06],
              [0.0, -0.21],
              [-0.032, -0.05],
            ],
            0.026,
            kit.metal,
            kit.glow,
            0.7,
          );
        });
        kit.lathe(
          out,
          [
            [wrist + 0.01, 0.066],
            [wrist + 0.035, 0.07],
          ],
          kit.dark,
        );
      },
      left(kit, out, wrist) {
        for (const [i, k] of [1, 0.8, 0.6].entries())
          kit.put(
            out,
            [0.045, wrist * (0.85 - i * 0.28), -0.01],
            [0, 0.45, 0],
            (made) =>
              kit.plate(
                made,
                [
                  [0, -0.02],
                  [0.05, -0.015],
                  [0.115, 0.075],
                  [0.03, 0.03],
                  [0, 0.02],
                ].map(([x, y]) => [x * k, y * k]),
                0.024,
                i % 2 ? kit.metal : kit.main,
                kit.dark,
              ),
          );
      },
      shin: [
        [0, 0.05],
        [0.35, 0.062],
        [0.75, 0.044],
      ],
      boot: { wide: 0.064, long: 0.115, high: 0.045, power: 2.2, toe: 0.55 },
      leg(kit, out, drop) {
        // Small wings at the ankles.
        for (const i of [0, 1])
          kit.put(
            out,
            [0.045, -drop * 0.78 + i * 0.035, -0.02],
            [0, 1.1, 0],
            (made) =>
              kit.plate(
                made,
                [
                  [0, -0.018],
                  [0.045, -0.012],
                  [0.1 - i * 0.02, 0.06],
                  [0.025, 0.025],
                  [0, 0.018],
                ],
                0.02,
                i ? kit.metal : kit.glow,
                kit.dark,
              ),
          );
      },
    },
    systems: {
      name: "Systems",
      head(kit, out, full) {
        shell(kit, out, { front: 0.98, side: 2.2, grow: 1.1, blocky: 2 });
        const { skull, middle } = kit.size;
        pods(
          kit,
          out,
          0.066,
          [
            [-0.02, 1],
            [0.03, 1],
            [0.03, 0.6],
            [0.05, 0.6],
          ],
          [kit.metal, kit.dark, kit.metal],
          { n: 6 },
        );
        if (!full) return;
        // A heavy brow and two horns.
        kit.blob(
          out,
          [0, middle + skull[1] * 0.62, skull[2] * 0.98],
          [skull[0] * 0.72, 0.03, 0.035],
          kit.dark,
          5,
          0,
          20,
        );
        kit.blob(
          out,
          [0, middle + skull[1] * 0.62, skull[2] * 0.98 + 0.028],
          [0.034, 0.02, 0.016],
          kit.glow,
          4,
          0,
          12,
        );
        for (const [, side] of kit.sides)
          kit.put(
            out,
            [skull[0] * 0.66, middle + skull[1] * 0.86, 0.03],
            [0.35, 0, -0.5],
            (made) => {
              kit.lathe(
                made,
                [
                  [0, 0.042],
                  [0.035, 0.042],
                  [0.035, 0.032],
                  [0.13, 0.012],
                ],
                [kit.dark, kit.dark, kit.metal],
                { n: 8 },
              );
            },
            side,
          );
      },
      cuff: [
        [-1.02, 0.074],
        [-0.62, 0.078],
        [-0.6, 0.066],
        [-0.16, 0.06],
      ],
      cuffPower: 5,
      right(kit, out, wrist) {
        // A drill.
        const tip = 0.185;
        const steps = [[wrist - tip, 0.004]];
        for (let i = 5; i > 0; i--) {
          const r = 0.074 * (1 - (i - 1) / 5.4);
          steps.push(
            [wrist - (tip * i) / 5.4 + 0.004, r * 0.78],
            [wrist - (tip * i) / 5.4 + 0.018, r],
          );
        }
        steps.push([wrist + 0.005, 0.074]);
        kit.lathe(out, steps, [kit.metal, kit.dark], { n: 14 });
      },
      left(kit, out, wrist) {
        // A thick slab.
        kit.put(out, [0.084, wrist * 0.72, 0], [0, Math.PI / 2, 0], (made) => {
          kit.plate(
            made,
            [
              [-0.1, -0.09],
              [-0.07, -0.125],
              [0.07, -0.125],
              [0.1, -0.09],
              [0.1, 0.09],
              [0.07, 0.125],
              [-0.07, 0.125],
              [-0.1, 0.09],
            ],
            0.045,
            kit.main,
            kit.dark,
            0.84,
          );
          for (const [x, y] of [
            [-0.06, 0.08],
            [0.06, 0.08],
            [-0.06, -0.08],
            [0.06, -0.08],
          ])
            kit.blob(
              made,
              [x, y, 0.024],
              [0.013, 0.013, 0.01],
              kit.metal,
              2,
              0,
              8,
            );
          kit.blob(
            made,
            [0, 0, 0.022],
            [0.016, 0.05, 0.014],
            kit.glow,
            4,
            0,
            10,
          );
        });
      },
      shin: [
        [0, 0.07],
        [0.42, 0.074],
        [0.44, 0.062],
        [0.78, 0.058],
      ],
      shinPower: 5,
      boot: { wide: 0.082, long: 0.112, high: 0.066, power: 6 },
      leg(kit, out, drop) {
        kit.blob(
          out,
          [0, -drop * 0.34, 0.052],
          [0.05, 0.04, 0.026],
          kit.dark,
          5,
          0,
          14,
        );
        kit.blob(
          out,
          [0, -drop * 0.34, 0.076],
          [0.018, 0.018, 0.012],
          kit.metal,
          2,
          0,
          10,
        );
      },
    },
    apps: {
      name: "Apps",
      head(kit, out, full) {
        shell(kit, out, { front: 1.0, side: 2.02, grow: 1.08 });
        const { skull, middle } = kit.size;
        pods(
          kit,
          out,
          0.064,
          [
            [-0.02, 1],
            [0.02, 1],
            [0.034, 0.55],
          ],
          [kit.dark, kit.metal, kit.metal],
        );
        if (!full) return;
        // A crest from the brow to the back, like a knight.
        kit.put(out, [0, middle, 0], [0, -Math.PI / 2, 0], (made) => {
          const arc = (r, from, to) =>
            Array.from({ length: 9 }, (_, i) => {
              const a = kit.mix(from, to, i / 8);
              return [
                Math.cos(a) * skull[2] * r[0],
                Math.sin(a) * skull[1] * r[1],
              ];
            });
          const inside = arc([1.0, 1.0], 0.75, 2.75),
            outside = arc([1.3, 1.5], 0.72, 2.9);
          for (let i = 0; i < 8; i++)
            kit.plate(
              made,
              [inside[i], outside[i], outside[i + 1], inside[i + 1]],
              0.05,
              i % 2 ? kit.main : kit.metal,
              kit.dark,
              0.94,
            );
        });
        for (const [, side] of kit.sides)
          kit.put(
            out,
            [skull[0] * 0.99, middle - skull[1] * 0.42, skull[2] * 0.42],
            [0, 1.1, 0],
            (made) =>
              kit.plate(
                made,
                [
                  [-0.05, 0.06],
                  [0.05, 0.06],
                  [0.045, -0.02],
                  [0.0, -0.075],
                  [-0.045, -0.02],
                ],
                0.03,
                kit.main,
                kit.metal,
                0.75,
              ),
            side,
          );
      },
      cuff: [
        [-1.0, 0.068],
        [-0.72, 0.074],
        [-0.7, 0.062],
        [-0.42, 0.068],
        [-0.4, 0.054],
        [-0.12, 0.058],
      ],
      right(kit, out, wrist) {
        // A great square fist.
        kit.blob(
          out,
          [0, wrist - 0.052, 0.004],
          [0.084, 0.07, 0.084],
          kit.main,
          5,
          0,
          20,
        );
        for (const z of [-0.054, -0.018, 0.018, 0.054])
          kit.blob(
            out,
            [0, wrist - 0.117, z + 0.004],
            [0.07, 0.02, 0.016],
            kit.metal,
            4,
            0,
            10,
          );
        kit.blob(
          out,
          [0.084, wrist - 0.05, 0.004],
          [0.014, 0.03, 0.03],
          kit.glow,
          3,
          0,
          12,
        );
      },
      left(kit, out, wrist) {
        // A kite shield.
        kit.put(out, [0.08, wrist * 0.7, 0], [0, Math.PI / 2, 0], (made) => {
          const outline = [
            [-0.1, 0.1],
            [0, 0.13],
            [0.1, 0.1],
            [0.095, -0.02],
            [0, -0.17],
            [-0.095, -0.02],
          ];
          kit.plate(made, outline, 0.036, kit.main, kit.metal, 0.82);
          kit.plate(
            made,
            outline.map(([x, y]) => [x * 0.42, y * 0.55]),
            0.058,
            kit.metal,
            kit.glow,
            0.7,
          );
        });
      },
      shin: [
        [0, 0.066],
        [0.3, 0.07],
        [0.32, 0.058],
        [0.58, 0.064],
        [0.6, 0.05],
        [0.8, 0.054],
      ],
      boot: { wide: 0.074, long: 0.108, high: 0.055, power: 3.2 },
      leg(kit, out, drop) {
        kit.put(out, [0, -drop * 0.14, 0.05], [0, 0, 0], (made) =>
          kit.plate(
            made,
            [
              [-0.045, 0.02],
              [0, 0.05],
              [0.045, 0.02],
              [0.035, -0.035],
              [0, -0.06],
              [-0.035, -0.035],
            ],
            0.03,
            kit.main,
            kit.metal,
            0.7,
          ),
        );
      },
    },
    data: {
      name: "Data",
      head(kit, out, full) {
        shell(kit, out, { front: 0.94, side: 1.78, grow: 1.12 });
        const { skull, middle } = kit.size;
        pods(
          kit,
          out,
          0.07,
          [
            [-0.02, 1],
            [0.012, 1],
            [0.012, 0.82],
            [0.03, 0.82],
            [0.03, 0.6],
            [0.045, 0.6],
          ],
          [kit.dark, kit.metal, kit.dark, kit.metal, kit.glow],
        );
        if (!full) return;
        // A scope on one side and a dish on top.
        kit.put(
          out,
          [skull[0] * 1.12, middle + 0.045, 0.02],
          [Math.PI / 2, 0, 0],
          (made) =>
            kit.lathe(
              made,
              [
                [-0.06, 0.03],
                [0.06, 0.036],
                [0.06, 0.046],
                [0.15, 0.05],
                [0.15, 0.038],
                [0.142, 0.034],
              ],
              [kit.dark, kit.dark, kit.metal, kit.main, kit.metal, kit.glow],
            ),
        );
        kit.put(
          out,
          [-0.02, middle + skull[1] * 1.08, -0.02],
          [0.75, 0, 0.18],
          (made) =>
            kit.lathe(
              made,
              [
                [-0.02, 0.02],
                [0.04, 0.014],
                [0.05, 0.04],
                [0.085, 0.1],
                [0.092, 0.092],
                [0.062, 0.03],
                [0.12, 0.012],
              ],
              [kit.dark, kit.main, kit.main, kit.metal, kit.metal, kit.glow],
            ),
        );
      },
      cuff: [
        [-1.0, 0.066],
        [-0.76, 0.066],
        [-0.74, 0.056],
        [-0.68, 0.056],
        [-0.66, 0.066],
        [-0.42, 0.066],
        [-0.4, 0.054],
        [-0.12, 0.054],
      ],
      right(kit, out, wrist) {
        // A telescope with a lens.
        kit.lathe(
          out,
          [
            [wrist - 0.135, 0.03],
            [wrist - 0.15, 0.038],
            [wrist - 0.15, 0.05],
            [wrist - 0.09, 0.05],
            [wrist - 0.09, 0.063],
            [wrist - 0.03, 0.063],
            [wrist - 0.03, 0.077],
            [wrist + 0.02, 0.077],
          ],
          [
            kit.glow,
            kit.glow,
            kit.metal,
            kit.main,
            kit.metal,
            kit.dark,
            kit.metal,
            kit.main,
          ],
          { n: 18 },
        );
      },
      left(kit, out, wrist) {
        // Stacked discs, like a database.
        for (const i of [0, 1, 2]) {
          const y = wrist * 0.98 + i * 0.042;
          kit.lathe(
            out,
            [
              [y, 0.08],
              [y + 0.026, 0.08],
              [y + 0.032, 0.08],
            ],
            [kit.dark, kit.main, kit.metal],
            { n: 20 },
          );
          kit.blob(
            out,
            [0.09, y + 0.013, 0.02],
            [0.012, 0.008, 0.012],
            kit.glow,
            2,
            0,
            8,
          );
        }
      },
      shin: [
        [0, 0.074],
        [0.2, 0.074],
        [0.22, 0.056],
        [0.28, 0.056],
        [0.3, 0.07],
        [0.5, 0.07],
        [0.52, 0.05],
        [0.58, 0.05],
        [0.6, 0.064],
        [0.78, 0.064],
      ],
      boot: { wide: 0.082, long: 0.096, high: 0.05, power: 2 },
      leg(kit, out, drop) {
        kit.blob(
          out,
          [0.066, -drop * 0.6, 0.01],
          [0.014, 0.014, 0.014],
          kit.glow,
          2,
          0,
          10,
        );
      },
    },
    functional: {
      name: "Functional",
      head(kit, out, full) {
        shell(kit, out, { front: 0.86, side: 2.0, grow: 1.07, peak: 0.34 });
        const { skull, middle } = kit.size;
        pods(
          kit,
          out,
          0.06,
          [
            [-0.02, 1],
            [0.05, 0],
          ],
          [kit.metal, kit.metal],
          { n: 4 },
        );
        if (!full) return;
        // Crystals grow from the head like a crown.
        const top = middle + skull[1] * 0.78;
        spike(
          kit,
          out,
          [0, top + 0.02, skull[2] * 0.34],
          [0.22, 0, 0],
          0.2,
          0.036,
          [kit.metal, kit.glow],
        );
        for (const [, side] of kit.sides) {
          spike(
            kit,
            out,
            [skull[0] * 0.44, top, 0.01],
            [0.05, 0, -0.38],
            0.165,
            0.033,
            [kit.main, kit.metal],
            side,
          );
          spike(
            kit,
            out,
            [skull[0] * 0.8, top - 0.045, -0.03],
            [-0.1, 0, -0.85],
            0.13,
            0.028,
            [kit.dark, kit.main],
            side,
          );
        }
      },
      cuff: [
        [-1.0, 0.05],
        [-0.7, 0.076],
        [-0.1, 0.046],
      ],
      cuffSides: 6,
      right(kit, out, wrist) {
        // Three crystals close like a claw.
        kit.lathe(
          out,
          [
            [wrist - 0.02, 0.06],
            [wrist + 0.012, 0.072],
          ],
          kit.dark,
          { n: 6 },
        );
        for (const i of [0, 1, 2]) {
          const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
          spike(
            kit,
            out,
            [Math.cos(a) * 0.052, wrist - 0.005, Math.sin(a) * 0.052],
            [Math.PI - Math.sin(a) * 0.16, 0, Math.cos(a) * -0.16],
            0.17,
            0.03,
            [kit.metal, i ? kit.main : kit.glow],
          );
        }
      },
      left(kit, out, wrist) {
        // A crystal shield that floats beside the arm.
        kit.put(out, [0.105, wrist * 0.75, 0], [0, Math.PI / 2, 0], (made) => {
          kit.plate(
            made,
            [
              [0, 0.165],
              [0.085, 0.035],
              [0.06, -0.08],
              [0, -0.165],
              [-0.06, -0.08],
              [-0.085, 0.035],
            ],
            0.05,
            kit.metal,
            kit.main,
            0.5,
          );
          kit.blob(
            made,
            [0, 0, 0.022],
            [0.02, 0.034, 0.016],
            kit.glow,
            1.4,
            0,
            10,
          );
        });
      },
      shin: [
        [0, 0.046],
        [0.45, 0.074],
        [0.8, 0.042],
      ],
      shinSides: 6,
      boot: { wide: 0.066, long: 0.115, high: 0.05, power: 1.6, toe: 0.4 },
      leg(kit, out, drop) {
        spike(
          kit,
          out,
          [0, -drop * 0.42, 0.05],
          [-0.18, 0, 0],
          drop * 0.42 + 0.06,
          0.026,
          [kit.metal, kit.glow],
        );
      },
    },
  };

  // The element shapes the shoulders, so it shows even without color.
  const shoulders = {
    neutral(kit, out) {
      kit.blob(out, [0.01, 0.012, 0], [0.074, 0.06, 0.074], kit.main, 3, 0, 16);
    },
    earth(kit, out) {
      kit.lathe(
        out,
        [
          [-0.03, 0.066],
          [0.02, 0.084],
          [0.05, 0.05],
        ],
        [kit.dark, kit.main, kit.metal],
        { n: 6 },
      );
      kit.put(out, [0.045, 0.028, 0.01], [0.3, 0.4, -0.7], (made) =>
        kit.lathe(
          made,
          [
            [0, 0.042],
            [0.04, 0.028],
          ],
          [kit.metal, kit.main],
          { n: 5 },
        ),
      );
    },
    fire(kit, out) {
      kit.blob(
        out,
        [0.008, 0.008, 0],
        [0.074, 0.056, 0.074],
        kit.main,
        2.6,
        0,
        16,
      );
      for (const [i, long] of [0.11, 0.14, 0.1].entries())
        spike(
          kit,
          out,
          [0.035, 0.02, (i - 1) * -0.036],
          [(i - 1) * -0.3, 0, -1.0],
          long,
          0.024,
          [kit.metal, kit.glow],
        );
    },
    water(kit, out) {
      kit.blob(out, [0.014, 0.01, 0], [0.084, 0.062, 0.08], kit.main, 2, 0, 18);
      kit.ring(out, [0.014, -0.006, 0], [0.082, 0.078], 0.01, kit.metal, 20);
      kit.blob(
        out,
        [0.05, 0.045, 0.03],
        [0.018, 0.014, 0.018],
        kit.glow,
        2,
        0,
        8,
      );
    },
    wind(kit, out) {
      for (const i of [0, 1, 2])
        kit.put(
          out,
          [0.004 + i * 0.012, 0.042 - i * 0.03, 0],
          [-Math.PI / 2, 0, -0.22 - i * 0.26],
          (made) =>
            kit.plate(
              made,
              [
                [-0.05, -0.06],
                [0.045, -0.055],
                [0.125 - i * 0.012, 0.0],
                [0.045, 0.055],
                [-0.05, 0.06],
              ],
              0.024,
              i % 2 ? kit.metal : kit.main,
              kit.dark,
              0.82,
            ),
        );
    },
    spirit(kit, out) {
      kit.lathe(
        out,
        [
          [-0.02, 0.078],
          [0.012, 0.084],
          [0.03, 0.05],
        ],
        [kit.dark, kit.main, kit.dark],
      );
      kit.blob(out, [0.02, 0.078, 0], [0.03, 0.03, 0.03], kit.glow, 2, 0, 14);
      kit.ring(out, [0.02, 0.078, 0], [0.05, 0.05], 0.007, kit.metal, 18);
    },
  };

  // A shell over the chest, from one height to another. Heights are shares of
  // the torso, and it follows the shape underneath.
  function vest(
    kit,
    out,
    rows,
    tones,
    { grow = 1.09, blocky = 0, n = 24 } = {},
  ) {
    const { waist, chest, depth, high, power } = kit.size;
    const around = [
      [0.055, waist, depth * 0.86],
      [high * 0.55, chest * 0.96, depth],
      [high - 0.035, chest, depth * 0.94],
      [high, chest * 0.72, depth * 0.62],
    ];
    const at = (y) => {
      const j = Math.max(
        1,
        around.findIndex((row) => row[0] >= y),
      );
      const [a, b] = [around[j - 1], around[j]];
      const t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
      return [kit.mix(a[1], b[1], t), kit.mix(a[2], b[2], t)];
    };
    // The torso is widest a little above its middle. A plate that spans that
    // place bends there too, so the body never shows through.
    const full = [],
      paint = [tones[0]];
    for (const [i, [share, k = 1]] of rows.entries()) {
      const [before, was = 1] = rows[i - 1] ?? [1];
      for (const bend of [0.55, 1 - 0.035 / high])
        if (before < bend - 0.01 && share > bend + 0.01) {
          full.push([
            bend,
            kit.mix(was, k, (bend - before) / (share - before)),
          ]);
          paint.push(tones[i % tones.length]);
        }
      full.push([share, k]);
      if (i) paint.push(tones[i % tones.length]);
    }
    paint.push(tones[rows.length % tones.length]);
    kit.lathe(
      out,
      full.map(([share, k]) => {
        const y = Math.min(high - 0.002, share * high);
        const [w, d] = at(y);
        return [y, w * grow * k, d * grow * k];
      }),
      paint,
      { power: power + blocky, n },
    );
  }
  // Chest pieces.
  const chests = {
    web(kit, out) {
      vest(
        kit,
        out,
        [[0.4, 0.94], [0.46], [0.86], [0.98, 0.98]],
        [kit.metal, kit.main, kit.metal],
      );
      kit.ring(
        out,
        [0, kit.size.high + 0.012, 0],
        [0.085, 0.08],
        0.016,
        kit.main,
        22,
      );
    },
    scripting(kit, out) {
      const { high, depth } = kit.size;
      vest(kit, out, [[0.56, 0.96], [0.6], [0.9]], [kit.dark, kit.main], {
        grow: 1.06,
      });
      // A scarf with two tails.
      kit.ring(out, [0, high + 0.006, 0], [0.092, 0.086], 0.024, kit.metal, 22);
      for (const [i, x] of [-0.04, 0.03].entries())
        kit.put(out, [x, high, -depth * 0.8], [-0.5 - i * 0.18, 0, 0], (made) =>
          kit.plate(
            made,
            [
              [-0.026, 0.01],
              [0.026, 0.01],
              [0.034, -0.15],
              [0.0, -0.175 - i * 0.03],
              [-0.03, -0.14],
            ],
            0.018,
            kit.metal,
            kit.dark,
          ),
        );
    },
    systems(kit, out) {
      const { high, chest, waist } = kit.size;
      vest(
        kit,
        out,
        [[0.34, 0.98], [0.4], [0.95], [1, 0.94]],
        [kit.dark, kit.main, kit.metal],
        { grow: 1.12, blocky: 2 },
      );
      for (const [, side] of kit.sides)
        for (const i of [0, 1])
          kit.blob(
            out,
            [
              side * kit.mix(waist, chest, 0.55) * 0.62,
              high * 0.42 - i * 0.024,
              kit.size.depth * 1.06,
            ],
            [0.022, 0.007, 0.012],
            kit.glow,
            4,
            0,
            8,
          );
    },
    apps(kit, out) {
      vest(
        kit,
        out,
        [
          [0.28, 0.9],
          [0.32],
          [0.44, 1.02],
          [0.44, 0.96],
          [0.48],
          [0.6, 1.02],
          [0.6, 0.98],
          [0.62, 1.03],
          [0.94, 1.03],
          [1, 0.98],
        ],
        [
          kit.dark,
          kit.metal,
          kit.dark,
          kit.dark,
          kit.main,
          kit.dark,
          kit.dark,
          kit.main,
          kit.metal,
        ],
        { grow: 1.07 },
      );
    },
    data(kit, out) {
      const { high, depth } = kit.size;
      vest(
        kit,
        out,
        [
          [0.36, 0.94],
          [0.4],
          [0.5],
          [0.5, 0.94],
          [0.56, 0.94],
          [0.56],
          [0.92],
          [1, 0.96],
        ],
        [
          kit.dark,
          kit.main,
          kit.dark,
          kit.metal,
          kit.dark,
          kit.main,
          kit.metal,
        ],
      );
      // A row of lights that counts.
      for (const i of [-1.5, -0.5, 0.5, 1.5])
        kit.blob(
          out,
          [i * 0.03, high * 0.45, depth * 1.06],
          [0.009, 0.009, 0.008],
          i > 0 ? kit.dark : kit.glow,
          3,
          0,
          8,
        );
    },
    functional(kit, out) {
      const { high, chest } = kit.size;
      vest(
        kit,
        out,
        [[0.38, 0.8], [0.58, 1.04], [0.9], [1, 0.9]],
        [kit.metal, kit.main, kit.dark],
        { n: 8, grow: 1.12 },
      );
      for (const [, side] of kit.sides)
        spike(
          kit,
          out,
          [chest * 0.62, high * 0.96, -0.02],
          [-0.35, 0, -0.5],
          0.085,
          0.024,
          [kit.metal, kit.glow],
          side,
        );
    },
  };
  // Back pieces. The first list stays still and the second one glows. All
  // reach past the body, so they show from the front.
  const backs = {
    web(kit, solid) {
      // Two solar panels.
      kit.blob(solid, [0, 0, -0.018], [0.05, 0.05, 0.03], kit.dark, 5, 0, 14);
      for (const [, side] of kit.sides)
        kit.put(
          solid,
          [0.04, 0.03, -0.035],
          [0, 0.16, 0.22],
          (made) => {
            kit.lathe(
              made,
              [
                [-0.012, 0.01],
                [0.012, 0.01],
              ],
              kit.metal,
              { n: 8 },
            );
            kit.blob(
              made,
              [0.08, 0, 0],
              [0.08, 0.01, 0.01],
              kit.metal,
              4,
              0,
              8,
            );
            for (const i of [0, 1])
              kit.put(made, [0.175 + i * 0.098, 0, 0], [0, 0, 0], (o) => {
                kit.plate(
                  o,
                  [
                    [-0.045, -0.085],
                    [0.045, -0.085],
                    [0.045, 0.085],
                    [-0.045, 0.085],
                  ],
                  0.022,
                  kit.dark,
                  kit.metal,
                  0.84,
                );
                kit.plate(
                  o,
                  [
                    [-0.032, -0.006],
                    [0.032, -0.006],
                    [0.032, 0.006],
                    [-0.032, 0.006],
                  ],
                  0.03,
                  kit.glow,
                );
              });
          },
          side,
        );
    },
    scripting(kit, solid, glowing) {
      jets(kit, solid, glowing, 0.8);
      for (const [, side] of kit.sides)
        kit.put(
          solid,
          [0.07, 0.02, -0.055],
          [0, 0.2, 0],
          (made) => {
            kit.plate(
              made,
              [
                [0, -0.05],
                [0.12, -0.02],
                [0.3, 0.1],
                [0.17, 0.09],
                [0, 0.05],
              ],
              0.03,
              kit.main,
              kit.metal,
              0.72,
            );
            kit.plate(
              made,
              [
                [0.02, -0.09],
                [0.13, -0.09],
                [0.25, -0.02],
                [0.12, -0.03],
                [0.02, -0.05],
              ],
              0.026,
              kit.metal,
              kit.glow,
              0.72,
            );
          },
          side,
        );
    },
    systems(kit, solid, glowing) {
      jets(kit, solid, glowing, 1.1);
      // Two tall exhausts.
      for (const [, side] of kit.sides)
        kit.put(
          solid,
          [0.125, 0.02, -0.055],
          [-0.1, 0, -0.32],
          (made) =>
            kit.lathe(
              made,
              [
                [-0.06, 0.036],
                [0.08, 0.036],
                [0.085, 0.045],
                [0.12, 0.045],
                [0.12, 0.03],
                [0.105, 0.028],
              ],
              [kit.dark, kit.main, kit.metal, kit.metal, kit.dark, kit.glow],
              { n: 12 },
            ),
          side,
        );
    },
    apps(kit, solid) {
      // A cape that opens toward the ground.
      const { high, depth, chest, drop } = kit.size;
      const top = high * 0.34,
        // Back legs are in the way of a long cape.
        fall = kit.size.splayed ? -high * 0.52 : -(high * 0.6 + drop * 0.7);
      const rows = 6,
        wide = chest * 0.92;
      kit.surface(
        solid,
        (u, v) => {
          const a = (u - 0.5) * 2;
          const w = kit.mix(wide, wide * 1.75, v);
          return [
            a * w,
            kit.mix(top, fall, v) - Math.abs(a) * 0.012,
            -0.03 - v * 0.075 + a * a * 0.03 + Math.cos(a * 8) * 0.01 * v,
          ];
        },
        18,
        rows,
        (v) => (v > 0.84 ? kit.metal : kit.main),
        [0, 0, 0.4],
      );
      for (const [, side] of kit.sides)
        kit.blob(
          solid,
          [side * wide * 0.92, top, -depth * 0.1],
          [0.028, 0.028, 0.022],
          kit.metal,
          2,
          0,
          10,
        );
    },
    data(kit, solid) {
      // A server with a reel on each side.
      kit.blob(solid, [0, 0.02, -0.05], [0.09, 0.12, 0.05], kit.dark, 6, 0, 18);
      for (const i of [0, 1, 2])
        kit.blob(
          solid,
          [0, 0.085 - i * 0.06, -0.098],
          [0.066, 0.018, 0.01],
          i % 2 ? kit.metal : kit.glow,
          5,
          0,
          12,
        );
      for (const [, side] of kit.sides)
        kit.put(
          solid,
          [0.1, 0.035, -0.06],
          [0, 0, -Math.PI / 2 + 0.25],
          (made) =>
            kit.lathe(
              made,
              [
                [-0.01, 0.03],
                [0.05, 0.03],
                [0.05, 0.085],
                [0.066, 0.085],
                [0.066, 0.035],
                [0.096, 0.035],
                [0.096, 0.085],
                [0.112, 0.085],
                [0.118, 0.03],
              ],
              [
                kit.dark,
                kit.main,
                kit.metal,
                kit.main,
                kit.glow,
                kit.main,
                kit.metal,
                kit.main,
                kit.dark,
              ],
              { n: 18 },
            ),
          side,
        );
    },
    functional(kit, solid) {
      // Crystals fan out behind the shoulders.
      kit.lathe(
        solid,
        [
          [-0.05, 0.02],
          [0, 0.05],
          [0.05, 0.02],
        ],
        kit.dark,
        { n: 6 },
      );
      for (const [, side] of kit.sides)
        for (const [i, angle] of [0.95, 1.4, 1.9].entries())
          spike(
            kit,
            solid,
            [Math.sin(angle) * 0.13, Math.cos(angle) * 0.13, -0.05],
            [0, 0, -angle],
            0.19 - i * 0.025,
            0.028,
            i % 2 ? [kit.metal, kit.glow] : [kit.main, kit.metal],
            side,
          );
    },
  };
  function jets(kit, solid, glowing, k) {
    kit.blob(solid, [0, 0, -0.018], [0.07, 0.06, 0.03], kit.dark, 5, 0, 14);
    for (const [, side] of kit.sides) {
      kit.put(
        solid,
        [0.06, 0, -0.045],
        [0.25, 0, 0.3],
        (made) =>
          kit.lathe(
            made,
            [
              [-0.09, 0.034],
              [-0.05, 0.026],
              [-0.045, 0.036],
              [0.05, 0.04],
              [0.085, 0.012],
            ].map(([y, r]) => [y, r * k]),
            [kit.glow, kit.metal, kit.main, kit.main, kit.metal],
            { n: 14 },
          ),
        side,
      );
      kit.put(
        glowing,
        [0.06, 0, -0.045],
        [0.25, 0, 0.3],
        (made) =>
          kit.lathe(
            made,
            [
              [-0.19, 0],
              [-0.13, 0.022 * k],
              [-0.088, 0.026 * k],
            ],
            kit.glow,
            { n: 10 },
          ),
        side,
      );
    }
  }

  // Everything a robot can wear at each place. Any place can stay empty.
  const names = Object.keys(families);
  const places = {
    head: names,
    shoulders: Object.keys(shoulders).filter((name) => name !== "neutral"),
    chest: names,
    back: names,
    right: names,
    left: names,
    forearms: names,
    legs: names,
  };
  // The first set comes from the languages and the element.
  const dress = ({ head, arms, legs }, element) => ({
    ...{ head, chest: head, back: legs, legs },
    ...{ right: arms, left: arms, forearms: arms },
    shoulders: places.shoulders.includes(element) ? element : null,
  });

  function wear(base) {
    const { rank, armor, size, part, sides, genes } = base;
    const own = colors[armor.element] ?? colors.neutral;
    const [main, dark, metal, glow] = own;
    const kit = { ...base, main, dark, metal, glow };
    // The best ranks have their own metal.
    if (rank === steps.jets) kit.metal = "#dcf5ff";
    if (rank === steps.ring) kit.metal = "#ffcf52";
    const full = rank >= steps.full;
    const wears = armor.wears ?? {};
    const piece = (place, all = families) =>
      Object.hasOwn(all, wears[place] ?? "") ? all[wears[place]] : null;
    piece("head")?.head(kit, part("helmet", [0, 0, 0], "head").solid, full);
    if (rank >= steps.shoulders)
      piece("chest", chests)?.(kit, part("chest", [0, 0, 0], "torso").solid);

    const arms = piece("forearms");
    const wrist = -size.reach * 0.95;
    for (let i = 0; i < genes.arms / 2; i++)
      for (const [end, side] of sides) {
        const guard = part("guard" + end + i, [0, 0, 0], "fore" + end + i);
        kit.put(
          guard.solid,
          [0, 0, 0],
          [0, 0, 0],
          (made) => {
            // Extra arms are slimmer, so they never touch each other.
            const k = i ? 0.82 : 1;
            if (arms)
              kit.lathe(
                made,
                arms.cuff.map(([y, w]) => [-wrist * y, w * k]),
                rank >= steps.trim
                  ? [kit.metal, main, main]
                  : [dark, main, main],
                { power: arms.cuffPower ?? 2, n: arms.cuffSides ?? 16 },
              );
            if (!full || i) return;
            // Short robots, and those with more limbs, hold smaller tools.
            const tool = [];
            const hand = end === "R" ? "right" : "left";
            piece(hand)?.[hand](kit, tool, wrist);
            const small =
              kit.mix(0.8, 1, genes.height / 9) *
              (genes.arms > 2 || size.splayed ? 0.88 : 1);
            for (let n = 0; n < tool.length; n++) {
              if (n % 9 < 3) tool[n] *= small;
              if (n % 9 === 1) tool[n] += wrist * (1 - small);
              made.push(tool[n]);
            }
          },
          side,
        );
        if (rank >= steps.shoulders && !i)
          kit.put(
            part("shoulder" + end, [0, 0, 0], "arm" + end + i).solid,
            [0.004, 0.006, 0],
            [0, 0, 0],
            (made) => piece("shoulders", shoulders)?.(kit, made),
            side,
          );
      }

    const legs = piece("legs");
    const { wide, long, high, power, toe = 1 } = legs?.boot ?? {};
    for (let i = 0; legs && i < size.pairs; i++)
      for (const [end, side] of sides) {
        const slim = size.pairs > 2 ? 0.86 : 1;
        const greave = part("greave" + end + i, [0, 0, 0], "shin" + end + i);
        kit.put(
          greave.solid,
          [0, 0, 0],
          [0, 0, 0],
          (made) => {
            kit.lathe(
              made,
              legs.shin.map(([y, w]) => [-size.drop * (1 - y), w * slim]),
              rank >= steps.trim ? [kit.metal, main, main] : [dark, main, main],
              { power: legs.shinPower ?? 2, n: legs.shinSides ?? 16 },
            );
            if (full) legs.leg(kit, made, size.drop);
          },
          side,
        );
        // The boot covers the whole foot.
        const boot = part("boot" + end + i, [0, 0, 0], "foot" + end + i).solid;
        const deep = long * slim,
          w = wide * slim,
          z = 0.028;
        kit.lathe(
          boot,
          [
            [-size.ankle - 0.002, w, deep, 0, z],
            [-size.ankle + 0.016, w, deep, 0, z],
            [-size.ankle + 0.016, w * 0.95, deep * 0.95, 0, z],
            [-size.ankle + high * 0.55, w * 0.95, deep * 0.9, 0, z * 0.8],
            [
              -size.ankle + high + 0.012,
              w * 0.72,
              deep * 0.55 * Math.max(0.8, toe),
              0,
              0,
            ],
          ],
          [dark, dark, main, main, rank >= steps.trim ? kit.metal : main],
          { power },
        );
        if (full)
          kit.blob(
            boot,
            [0, -size.ankle + high * 0.42, z + deep * 0.72],
            [w * 0.72 * Math.max(0.7, toe), high * 0.4, deep * 0.3],
            kit.metal,
            Math.max(2, power * 0.8),
            0,
            14,
          );
      }

    if (rank >= steps.jets && piece("back", backs)) {
      // Extra arms grow behind the first, so the back moves away from them.
      const away = -size.depth * 1.1 - (genes.arms / 2 - 1) * 0.045;
      const back = part("back", [0, size.high * 0.6, away], "torso");
      if (genes.arms > 2)
        kit.blob(
          back.solid,
          [0, 0, -away / 2 - 0.05],
          [0.04, 0.04, 0.1],
          dark,
          4,
          0,
          12,
        );
      piece("back", backs)(kit, back.solid, back.flat);
    }
    if (rank >= steps.ring) {
      // A slow ring of light behind the head.
      const z = -size.skull[2] * 1.12 - 0.055;
      const halo = part(
        "ring",
        [0, size.high + 0.028 + size.middle, z],
        "torso",
      );
      kit.put(halo.solid, [0, 0, 0], [Math.PI / 2, 0, 0], (made) =>
        kit.ring(made, [0, 0, 0], [0.275, 0.275], 0.014, kit.metal, 40),
      );
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        spike(
          kit,
          halo.solid,
          [Math.cos(a) * 0.275, Math.sin(a) * 0.275, 0],
          [0, 0, a - Math.PI / 2],
          i % 2 ? 0.07 : 0.11,
          0.02,
          i % 2 ? kit.metal : glow,
        );
      }
    }
  }

  // Languages by family. Others follow their paradigms and types below.
  const known = {
    web: "JavaScript,TypeScript,HTML,CSS,SCSS,Sass,Less,Vue,Svelte,Astro,PHP,CoffeeScript,Elm,Hack,Blade,Handlebars,Pug,MDX,ActionScript",
    scripting:
      "Python,Ruby,Shell,PowerShell,Lua,Luau,Perl,Raku,Groovy,Tcl,Awk,Batchfile,Fish,Vim Script,Vim script,AutoHotkey,GDScript,Crystal,Makefile,AppleScript",
    systems:
      "C,C++,Rust,Go,Zig,Assembly,D,Nim,Ada,Fortran,Verilog,SystemVerilog,VHDL,Odin,V,Pascal,CUDA,Objective-C++,GLSL,HLSL,CMake,Dockerfile,Solidity,Cython",
    apps: "Java,Kotlin,Swift,C#,Dart,Objective-C,Visual Basic .NET,Visual Basic 6.0,VBA,COBOL,ABAP,Apex,Smalltalk,Haxe,Delphi,ASP.NET,QML",
    data: "SQL,PLpgSQL,PLSQL,TSQL,R,Julia,MATLAB,Jupyter Notebook,SAS,Stata,Mathematica,Wolfram Language,HiveQL,Cypher,SPARQL,GraphQL,HCL,YAML,Prolog,APL,J,q",
    functional:
      "Haskell,Elixir,Erlang,Clojure,Scala,F#,OCaml,Gleam,Common Lisp,Scheme,Racket,Emacs Lisp,PureScript,Nix,Standard ML,Reason,ReScript,Idris,Agda,Lean,Rocq Prover,Coq,Lisp",
  };
  const named = new Map(
    Object.entries(known).flatMap(([family, names]) =>
      names.split(",").map((name) => [name.toLowerCase(), family]),
    ),
  );
  const hints = [
    ["data", /query|array|statistic|numerical|modeling|logic|data-?base/],
    ["web", /markup|style ?sheet|page description|template|web/],
    ["functional", /functional|dependently|lisp/],
    ["scripting", /script|command line|shell/],
    ["systems", /assembly|systems|hardware|shading|compiled|procedural/],
  ];
  function familyOf({ name, types = [], paradigms = [] }) {
    const found = named.get(name.toLowerCase());
    if (found) return found;
    const text = [...types, ...paradigms].join(" ").toLowerCase();
    return hints.find(([, hint]) => hint.test(text))?.[0] ?? "apps";
  }
  // The families of someone's code, the strongest first. One counts with 5%.
  function strongest(languages) {
    const total = languages.reduce((n, { bytes }) => n + bytes, 0);
    const sums = {};
    for (const language of languages) {
      const family = familyOf(language);
      sums[family] = (sums[family] ?? 0) + language.bytes;
    }
    return Object.keys(families)
      .filter((family) => sums[family] > 0 && sums[family] >= total * 0.05)
      .sort((a, b) => sums[b] - sums[a]);
  }
  // The head follows the strongest family, the arms the second and the legs
  // the third. Two families share the legs with the first, and one gives a
  // full set.
  function pick(languages) {
    const [head = "web", arms = head, legs = head] = strongest(languages);
    return { head, arms, legs };
  }
  return {
    ...{ wear, families, places, dress, known },
    ...{ familyOf, strongest, pick, colors, steps },
  };
})();
