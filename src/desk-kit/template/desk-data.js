// Everything a swap desk knows and may do. The desk's page and the hidden bridge page that
// other sites load both use this one class, so they follow the same rules.

import { today } from "./lib/dates.js";
import { getJson } from "./lib/get.js";
import { count } from "./lib/numbers.js";
import { checkMove } from "./lib/ring-finder.js";
import { checkPapers, ringCode } from "./lib/ring-terms.js";
import { blankCard, CARD_VERSION, homeLine, NO_NUMBER, toTable, wantsLine } from "./lib/swap-card.js";

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

/** One message between two sites holds 64 KB, with a few words around the list. That is enough for some 400 homes. */
const ONE_MESSAGE = 60_000;

export class Desk {
  /** Load the desk's three files once. They sit next to this module. */
  static load() {
    Desk.loading ??= (async () => {
      const read = (name) => getJson(new URL(`./${name}`, import.meta.url), { cache: "no-cache" });
      const [about, homes, flex] = await Promise.all([read("desk.json"), read("homes.json"), read("flex.json")]);
      return new Desk(about, homes, flex);
    })();
    return Desk.loading;
  }

  constructor(about, homes, flex = {}) {
    this.about = about;
    this.homes = homes;
    this.flex = flex;
  }

  home(id) {
    const wanted = String(id ?? "").trim().toUpperCase();
    return this.homes.find((card) => card.id.toUpperCase() === wanted);
  }

  /**
   * The public list: the same cards anybody can read on the page. One that is too long for a
   * message stays where it is, in the desk's public file, and the page that asked reads it there.
   */
  publicList() {
    const { key, name, short, prefix, rules, replyDays, updated, areas, madeUp } = this.about;
    const about = { v: CARD_VERSION, desk: key, name, short, prefix, rules, replyDays, updated, areas, madeUp: Boolean(madeUp) };
    const whole = { ...about, table: toTable(this.homes) };
    return JSON.stringify(whole).length > ONE_MESSAGE ? { ...about, file: "homes.json" } : whole;
  }

  /** What the agent says about the list. The list itself travels beside the answer. */
  readSwapList() {
    return {
      ok: true,
      homes: this.homes.length,
      updated: this.about.updated,
      note: "The list went privately to the page that asked. Do not repeat homes.",
      sly_data: { [`swap_list_${this.about.key}`]: this.publicList() },
    };
  }

  /**
   * One home by its number, or homes that fit a few simple wishes, the cheapest first. For somebody
   * who wants no steps, a home at street level comes before one with a lift. A card that leaves
   * something open is no match, but the answer names it: "not stated" is not the same as "no".
   */
  findHomes({ home, beds, no_steps, area, rent_max, pets, outside, garden, balcony } = {}) {
    const words = (card) => ({ home: card.id, is: `${homeLine(card, this.about.areas)}${card.home.beds !== null && card.home.pets === null ? ", pets not stated" : ""}`, wants: wantsLine(card, this.about.areas) });
    // A card without a rent comes last.
    const byRent = (a, b) => (a.home.rent ?? 1e9) - (b.home.rent ?? 1e9);
    const byDoor = (a, b) => (no_steps ? Number(Boolean(a.home.lift)) - Number(Boolean(b.home.lift)) : 0);
    if (home !== undefined) {
      const card = this.home(home);
      if (!card) return { ok: false, reason: `We have no home with the number ${home}.` };
      return { ok: true, found: 1, homes: [words(card)], ...(card.note ? { note: "The card on our page has the household's own words too." } : {}), ids: [card.id] };
    }
    const slug = this.areaSlug(area);
    if (area && !slug) return { ok: false, reason: `There is no area called ${area}. We have ${Object.values(this.about.areas).join(", ")}.` };
    const spaces = [garden && "garden", balcony && "balcony"].filter(Boolean);
    const wishes = [
      ["beds", beds !== undefined, (value) => value === beds, "how many bedrooms there are"],
      ["stairs", no_steps, (value) => value === 0, "how you get in"],
      ["area", slug, (value) => value === slug, "where the home is"],
      ["rent", rent_max !== undefined, (value) => value <= rent_max, "what the rent is"],
      ["pets", pets, (value) => value, "whether pets are allowed"],
      ["outdoor", outside || spaces.length, (value) => (spaces.length ? spaces.includes(value) : value !== "none"), "what is outside"],
    ].filter(([, asked]) => asked);
    const open = ({ home }) => wishes.filter(([fact]) => home[fact] === null);
    const fits = this.homes.filter(({ home }) => wishes.every(([fact, , ok]) => home[fact] === null || ok(home[fact])));
    const found = fits.filter((card) => !open(card).length);
    const unsure = fits.filter((card) => open(card).length);
    const unsaid = new Set(unsure.flatMap(open).map(([, , , words]) => words));
    const shown = [...found].sort(byRent).slice(0, 8).sort(byDoor);
    const more = unsure.length > 8 ? ` and ${unsure.length - 8} more` : "";
    return {
      ok: true,
      found: found.length,
      homes: shown.map(words),
      ...(found.length > 1 ? { order: byDoor(shown.at(-1), shown[0]) ? "street level first, then those with a lift" : "the cheapest first" } : {}),
      ...(unsure.length ? { not_stated: `${count(unsure.length, found.length ? "more card" : "card")} may fit, but ${unsure.length === 1 ? "does" : "do"} not say ${list.format(unsaid)}: ${unsure.slice(0, 8).map((card) => card.id).join(", ")}${more}.` } : {}),
      ids: (found.length ? found : unsure).map((card) => card.id),
    };
  }

  areaSlug(area) {
    const text = String(area ?? "").trim().toLowerCase();
    return Object.entries(this.about.areas).find(([slug, label]) => slug === text || label.toLowerCase() === text)?.[0];
  }

  /**
   * Would this household take that home, although its card does not say so? The answer
   * comes from what the household told its landlord it could live with, and never says why.
   * On a desk without a server these answers lie in flex.json, which anybody can open. A
   * landlord with a system of its own names its address as "answers" in desk.json instead.
   */
  async askHousehold({ home, beds = null, stairs = null, lift = null, area = null, rent = null, pets = null, outdoor = null }) {
    const card = this.home(home);
    if (!card) return { ok: false, reason: `We have no home with the number ${home}.` };
    const offered = { beds, stairs, lift, area: area === null ? null : this.areaSlug(area) ?? area, rent, pets, outdoor };
    if (Object.values(offered).every((fact) => fact === null)) return { ok: false, reason: `What is the home on offer to ${card.id} like? Say how many bedrooms or stairs it has, its area or its rent.` };
    const other = blankCard("OTHER", "");
    Object.assign(other.home, offered);
    // What the card says no to, and what it leaves open although the question is about it.
    const topics = checkMove(card, other).filter(({ topic, ok }) => topic !== "rules" && (ok === false || (ok === null && offered[topic] !== null))).map(({ topic }) => topic);
    const found = !topics.length ? { answer: "yes", says: "Yes. That already fits the card." }
      : this.about.answers ? await this.askOffice({ home: card.id, topics, offered }) : this.standingAnswers(card, topics, offered);
    const result = { home: card.id, ...found };
    return {
      ok: true,
      ...result,
      sly_data: { desk_answer: { desk: this.about.key, name: this.about.short, ...result, topics, offered, at: new Date().toISOString() } },
    };
  }

  /** Ask the landlord's own system. Whatever goes wrong there is no answer, and never a yes. */
  async askOffice(question) {
    const silent = { answer: "no_answer", says: "Our office did not answer that. Please ask again later." };
    try {
      const response = await fetch(this.about.answers, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ v: 1, desk: this.about.key, ...question }), credentials: "omit", signal: AbortSignal.timeout(15_000) });
      const { answer, says } = response.ok ? await response.json() : {};
      return ["yes", "no", "no_answer"].includes(answer) && typeof says === "string" && says.trim() ? { answer, says: says.trim().slice(0, 300) } : silent;
    } catch { return silent; }
  }

  /** What the household has told its landlord about these topics, as one answer. */
  standingAnswers(card, topics, offered) {
    const answers = topics.map((topic) => this.standingAnswer(card, topic, offered));
    if (answers.some((one) => !one)) return { answer: "no_answer", says: this.about.replyDays ? "We have no standing answer on that. We would have to phone them." : "The card does not say, and a noticeboard cannot ask. The note itself may tell you more." };
    const no = answers.find((one) => !one.yes);
    return no ? { answer: "no", says: no.says } : { answer: "yes", says: answers.map((one) => one.says).join(" ") };
  }

  /** The household's own words on one topic, when they cover what is offered. */
  standingAnswer(card, topic, offered) {
    const entry = (this.flex[card.id] || []).find((one) => one.topic === topic);
    if (!entry || !entry.yes) return entry || null;
    for (const [fact, value] of Object.entries(entry.only || {})) if (offered[fact] !== value) return { yes: false, says: `Only if this holds: ${fact === "pets" ? "pets are allowed" : fact}.` };
    const covered = {
      stairs: () => offered.stairs <= (entry.stairsMax ?? card.wants.stairsMax) && (!offered.lift || entry.liftOk || card.wants.liftOk !== false),
      area: () => (entry.areas || []).includes(offered.area),
      rent: () => offered.rent <= entry.rentMax,
      beds: () => offered.beds <= (entry.bedsMax ?? 0),
      outdoor: () => true,
      pets: () => true,
    }[topic];
    return covered?.() ? entry : { yes: false, says: "No. That is further than they said they could go." };
  }

  houseRules() {
    const { name, kind, ruleWords, replyDays, contact, madeUp, layout, ringCallers = [] } = this.about;
    const canReach = Object.keys(contact || {}).length > 0;
    return {
      ok: true,
      // This stands first, with the plain word. Further down, a small model once read past it and said yes.
      // And it does not say "desk", which comes out of a translation as a piece of furniture.
      ...(madeUp ? { are_you_real: `No. This ${layout === "board" ? "noticeboard" : "landlord"}, its homes and its tenants are made up for a demo.${canReach ? " The phone number and the address do not work." : ""}` } : {}),
      landlord: name,
      kind,
      // So does this. "We cannot refuse a swap if there are rent arrears", a small model once said, and quoted the rule against it.
      can_you_refuse: replyDays ? "Yes, when a swap breaks one of these rules." : "Each home's own landlord decides that.",
      rules: ruleWords,
      answer_within_days: replyDays ?? "This noticeboard is not a landlord. Each home's own landlord decides.",
      contact: canReach ? contact : "This desk has not said how to reach it.",
      handing_in: ringCallers.length ? "Bring us a ring when every household in it has signed. The page that put it together knocks here, and our own window opens for it." : "We take in no rings. Each household hands the ring in to its own landlord.",
    };
  }

  /**
   * Check a ring that somebody wants to hand in. Every signature is checked again here:
   * the desk does not take the calling page's word for it. The tenant's home need not be on the
   * public list. With one of our numbers, or with none, we find it by the tenancy number.
   */
  async checkRing(papers, code) {
    const ring = papers?.ring;
    if (!ring || !Array.isArray(ring.moves)) return { ok: false, reason: "No ring came with this request. Put a ring to everyone first." };
    const real = await ringCode(ring);
    if (String(code || real).trim().toUpperCase() !== real) return { ok: false, reason: `The papers are for ring ${real}, not ${code}.` };
    const checked = await checkPapers(papers);
    if (checked.problems.length) return { ok: false, reason: checked.problems[0] };
    if (checked.missing.length) return { ok: false, reason: `Not everybody has said yes yet: ${checked.missing.join(", ")}.` };
    const homes = ring.moves.map(({ from }) => from);
    const ours = homes.filter((id) => new RegExp(`^${this.about.prefix}-\\d{1,5}$`).test(id));
    const unlisted = [...ours.filter((id) => !this.home(id)), ...homes.filter((id) => id === NO_NUMBER)];
    if (!ours.length && !unlisted.length) return { ok: false, reason: `None of the homes in ring ${real} is one of ours.` };
    return { ok: true, code: real, signed: checked.signed.length, ours, unlisted };
  }

  /** The receipt for a checked ring. How the ring itself gets here is in bridge/delivery.js. */
  receiptFor(check, now = new Date()) {
    const { key, prefix, replyDays, name } = this.about;
    const received = today(now);
    return {
      desk: key,
      name,
      reference: `${prefix}-${received.slice(0, 4)}-${check.code.replace("-", "").slice(0, 5)}`,
      code: check.code,
      received,
      reply_by: replyDays ? today(now, replyDays) : null,
    };
  }

  /** The address of the desk's own page. */
  get page() {
    return new URL("./", import.meta.url).href;
  }

  /** Rings handed in from this browser, kept in this browser only. */
  static received() {
    try { return JSON.parse(localStorage.getItem("swap-desk-rings") || "[]"); } catch { return []; }
  }

  static remember(receipt) {
    try {
      const rest = Desk.received().filter((one) => one.reference !== receipt.reference || one.desk !== receipt.desk);
      localStorage.setItem("swap-desk-rings", JSON.stringify([receipt, ...rest].slice(0, 20)));
    } catch { /* A private window may refuse storage. The receipt is still shown. */ }
  }
}
