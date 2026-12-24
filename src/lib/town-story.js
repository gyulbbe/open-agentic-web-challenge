// The demo's story, as checks. The town generator keeps the first town in which it holds,
// and the tests run it again on the published files.
//
// The story, seen from Maya's flat (HR-12): no two-way swap exists. No ring closes on what
// the three landlords publish. One does once somebody has read the Canal Quarter's
// handwriting. Then one household drops out, and the ring can be mended by asking one
// other household one question.

import { RingFinder, ringId } from "./ring-finder.js";
import { blankCard, copyCard, writeField, parseValue } from "./swap-card.js";

export const MAYA = "HR-12";
export const DUARTES = "CQ-05";
export const WALTER = "MC-08";
export const TOMASZ = "SB-07";
export const NOOR = "SB-19";
export const TRICKSTER = "CQ-11";

const CAST = [MAYA, WALTER, TOMASZ, NOOR];

export const FIRST_RING = ringId([MAYA, DUARTES, WALTER, TOMASZ]);
export const MENDED_RING = ringId([MAYA, DUARTES, WALTER, NOOR]);

export const TOWN_AREAS = {
  harbour: "Harbour", ropewalks: "Ropewalks", canalside: "Canalside", millrace: "Millrace", hill: "St Brigid's Hill", northgate: "Northgate",
};

/** Names people use for the areas in their own notes, on top of the printed ones. */
export const AREA_ALIASES = { ...TOWN_AREAS, hill: "Hill" };

export const TOWN_RULES = {
  harbour_row: { spareRooms: 1, perRoom: 2 },
  millrace: { spareRooms: 1, perRoom: 2 },
  saint_brigids: { spareRooms: 1, perRoom: 2, stepFreeForNeed: true },
  canal_quarter: { spareRooms: 1, perRoom: 2 },
};

/** A noticeboard card before anybody has read the note: only the big letters on top. */
export function boardCard(entry) {
  const card = blankCard(entry.id, "canal_quarter");
  card.home.beds = entry.beds;
  card.home.area = entry.area;
  card.wants.bedsMin = entry.want[0];
  card.wants.bedsMax = entry.want[1];
  card.note = entry.note;
  card.lang = entry.lang;
  return card;
}

/** The same card once its note has been read correctly. */
export function readBoardCard(entry) {
  const card = boardCard(entry);
  for (const [field, value] of entry.facts) writeField(card, field, parseValue(field, value, AREA_ALIASES));
  return card;
}

/** Put the four lists together, with some of the handwritten cards read. */
export function townFinder(town, board, readIds, setAside = new Set()) {
  const cards = [];
  const unread = new Set();
  for (const { homes } of Object.values(town)) for (const card of homes) cards.push(copyCard(card));
  for (const entry of board) {
    if (setAside.has(entry.id)) continue;
    const read = readIds.has(entry.id);
    cards.push(read ? readBoardCard(entry) : boardCard(entry));
    if (!read) unread.add(entry.id);
  }
  const finder = new RingFinder(cards, TOWN_RULES, { answerers: new Set(["harbour_row", "millrace", "saint_brigids"]), unread });
  finder.card(MAYA).mine = true;
  return finder;
}

/**
 * Find the first way in which this town breaks the story, with the ring that breaks it.
 *
 * @returns {{why:string, ring?:object}|null} null when the story holds
 */
export function storyProblem(town, board) {
  const before = townFinder(town, board, new Set());
  const early = before.rings(MAYA)[0];
  if (early) return { why: "A ring already closes for Maya before any note is read.", ring: early };
  const possible = before.rings(MAYA, { state: "unread", max: 4, limit: 20_000 });
  if (!possible.some((ring) => ring.id === FIRST_RING)) return { why: "The ring through the Duartes is not even possible." };
  const notes = before.notesToRead(MAYA);
  const toRead = notes.map((note) => note.id);
  for (const id of [DUARTES, TRICKSTER]) {
    // Another note got ahead because of the ring it is in, so that ring is to blame.
    const ahead = notes.filter((note) => note.ring.homes.some((home) => !home.startsWith("CQ") && !CAST.includes(home)));
    if (!toRead.includes(id)) return { why: `${id} is not among the first notes to read.`, ring: ahead.at(-1)?.ring };
  }
  const warned = new Set(board.filter((entry) => entry.warnings).map((entry) => entry.id));
  for (const [when, read] of [["the first notes", toRead], ["every note", board.map((entry) => entry.id)]]) {
    const finder = townFinder(town, board, new Set(read), warned);
    const ready = finder.rings(MAYA);
    if (!ready.some((ring) => ring.id === FIRST_RING)) return { why: `After reading ${when}, the first ring is missing.` };
    if (ready[0].id !== FIRST_RING) return { why: `After reading ${when}, another ring comes first.`, ring: ready[0] };
    const other = ready.find((ring) => !ring.homes.includes(TOMASZ));
    if (other) return { why: `After reading ${when}, a ring closes without Tomasz, so nothing needs mending.`, ring: other };
    const mended = finder.mend(ready[0], [TOMASZ])[0];
    if (mended?.id !== MENDED_RING || mended.question?.home !== NOOR || mended.question?.topic !== "stairs") {
      return { why: `After reading ${when}, the ring is not mended through Noor.`, ring: mended };
    }
  }
  return null;
}
