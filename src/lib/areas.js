// The names of areas, the way people write them: "the Harbor", "Saint Brigids Hill" and
// "Ropewalk" are the Harbour, St Brigid's Hill and Ropewalks.

const plain = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Two ways to write one name have the same key. */
export const areaKey = (text) => String(text).toLowerCase().replace(/[.'’]/g, "").trim().replace(/^the\s+/, "").split(/[\s_]+/)
  .map((word) => (word === "saint" ? "st" : word.replace("harbor", "harbour").replace(/(?<=\w{3})s$/, ""))).join(" ");

/** A pattern, without groups of its own, that finds the name in a text whichever way it is written there. */
export const areaPattern = (name) => String(name).toLowerCase().trim().split(/\s+/)
  .map((word) => (/^(?:st\.?|saint)$/.test(word) ? "(?:st\\.?|saint)" : plain(word).replace("harbour", "harbou?r").replace(/['’]s$/, "(?:['’]?s)?").replace(/(?<=\w{3})s$/, "s?"))).join(" ");
