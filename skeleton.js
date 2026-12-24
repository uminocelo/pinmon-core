// Recipe 3: a robot skeleton from one player. The GitHub ID and the date the
// account was created are mixed into every gene. Each gene has its own draw,
// so adding a gene later never changes the ones a pinmon has.
const pinmonSkeleton = (() => {
  // Every option and how common it is, in the order that genes are drawn.
  const genes = {
    legs: { 2: 14, 4: 4, 6: 2 },
    arms: { 2: 14, 4: 4, 6: 2 },
    build: { standard: 4, slim: 3, broad: 3, wedge: 3, barrel: 2, block: 2 },
    head: { round: 4, square: 3, dome: 3, wedge: 3, wide: 2, tall: 2 },
    eyes: { round: 3, tall: 3, square: 2, slits: 2, visor: 2, single: 1 },
  };
  const numbers = ["height", "legs", "arms"];
  const limits = {
    height: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    ...Object.fromEntries(
      Object.entries(genes).map(([gene, odds]) => [
        gene,
        Object.keys(odds).map((v) => (numbers.includes(gene) ? Number(v) : v)),
      ]),
    ),
  };
  // A small, well-mixed hash that gives the same number everywhere.
  function draw({ id, created }, gene) {
    const text = `pinmon:3:${id}:${created}:${gene}`;
    let a = 0x9e3779b9,
      b = 0x85ebca6b;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193);
      b = Math.imul(b ^ c, 0x5bd1e995);
      b ^= b >>> 13;
    }
    a ^= b;
    a = Math.imul(a ^ (a >>> 16), 0x85ebca6b);
    a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35);
    return ((a ^ (a >>> 16)) >>> 0) / 2 ** 32;
  }
  function hex(h, s, l) {
    const part = (n) => {
      const k = (n + h / 30) % 12;
      const v =
        l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(v * 255)
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + part(0) + part(8) + part(4);
  }
  // Fixed genes replace drawn ones, for the starter robot of nicknames.
  function create(source, fixed = {}) {
    const made = {};
    for (const gene in limits) {
      const odds = limits[gene].map((v) => genes[gene]?.[v] ?? 1);
      let at = draw(source, gene) * odds.reduce((a, b) => a + b);
      const drawn = limits[gene][odds.findIndex((n) => (at -= n) < 0)];
      made[gene] = limits[gene].includes(fixed[gene]) ? fixed[gene] : drawn;
    }
    // The shell is soft, so any armor color fits over it. The light of the
    // eyes keeps its distance from the shell.
    const hue = draw(source, "hue") * 360;
    const drawn = {
      shell: hex(
        hue,
        0.12 + draw(source, "saturation") * 0.3,
        0.72 + draw(source, "lightness") * 0.16,
      ),
      frame: hex(hue, 0.16, 0.27),
      light: hex((hue + 110 + draw(source, "light") * 140) % 360, 0.95, 0.66),
    };
    for (const color in drawn)
      made[color] = /^#[0-9a-f]{6}$/i.test(fixed[color])
        ? fixed[color]
        : drawn[color];
    return made;
  }
  return { create, limits, numbers, colors: ["shell", "frame", "light"] };
})();
