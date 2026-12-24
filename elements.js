// The elements that a player's languages teach.
const pinmonElements = (() => {
  // Elements come from the paradigms of the player's languages.
  // Almost every language is a little imperative, so each element is divided
  // by how common its paradigms are.
  const elements = {
    earth: [0.19, /imperative|procedural|structured|systems/],
    fire: [0.12, /object|class-based|prototype|component/],
    water: [0.19, /functional|function-level|dataflow|expression/],
    wind: [
      0.11,
      /concurren|parallel|event|actor|process|reactive|synchronous|agent/,
    ],
    spirit: [
      0.19,
      /declarative|logic|constraint|meta|reflective|macro|array|stack|concatenative|generic|quantum|language-oriented|rule/,
    ],
  };
  // Functional languages built around concurrency teach two elements.
  const both = ["Elixir", "Erlang", "Gleam", "Clojure", "Scala"];
  // The elements that one language teaches, strongest first. A language
  // without known paradigms teaches none.
  function teaches({ name, paradigms = [] }) {
    if (both.includes(name)) return ["wind", "water"];
    const scores = {};
    for (const tag of new Set(paradigms.map((p) => p.toLowerCase()))) {
      const found = Object.keys(elements).find((e) => elements[e][1].test(tag));
      if (found) scores[found] = (scores[found] ?? 0) + 1 / elements[found][0];
    }
    return Object.keys(scores)
      .sort((a, b) => scores[b] - scores[a])
      .slice(0, 1);
  }
  // An element is learned with a tenth of the player's code, or 100 KB of it,
  // whichever comes first.
  const enough = { share: 0.1, bytes: 100000 };
  // Adds what the languages teach to the elements a pinmon already has, the
  // strongest first, while there is room. The first element stays first, and
  // none is ever lost.
  function learn(languages, known = [], room = 1) {
    const total = languages.reduce((n, { bytes }) => n + bytes, 0);
    const main = {},
      taught = {};
    for (const language of languages) {
      const list = language.bytes > 0 ? teaches(language) : [];
      if (list.length) main[list[0]] = (main[list[0]] ?? 0) + language.bytes;
      for (const e of list) taught[e] = (taught[e] ?? 0) + language.bytes;
    }
    const most = (amounts) => (a, b) => amounts[b] - amounts[a];
    const learned = Object.keys(taught)
      .filter(
        (e) => taught[e] >= enough.bytes || taught[e] >= total * enough.share,
      )
      .sort(most(taught));
    // Any amount of code is enough for the first element. A pinmon with
    // room for one gets it from the language used most recently, and others
    // from the largest.
    const [recent] = languages
      .filter((l) => l.bytes > 0 && teaches(l).length)
      .sort((a, b) => (b.usedAt ?? 0) - (a.usedAt ?? 0) || b.bytes - a.bytes);
    const first =
      room === 1 && recent?.usedAt
        ? teaches(recent).slice(0, 1)
        : Object.keys(main).sort(most(main)).slice(0, 1);
    const all = new Set([...known, ...(known.length ? [] : first), ...learned]);
    return [...all].slice(0, Math.max(known.length, room));
  }
  return { teaches, learn, names: Object.keys(elements) };
})();
