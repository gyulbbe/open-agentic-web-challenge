// Everything a swap desk knows and may do. The desk's page and the hidden bridge page that
// other sites load both use this one class, so they follow the same rules.

import { checkMove } from "./lib/ring-finder.js";
import { checkPapers, ringCode } from "./lib/ring-terms.js";
import { blankCard, CARD_VERSION, homeLine, toTable, wantsLine } from "./lib/swap-card.js";

const DAY = 86_400_000;

export class Desk {
  /** Load the desk's three files once. They sit next to this module. */
  static load() {
    Desk.loading ??= (async () => {
      const read = async (name) => {
        const response = await fetch(new URL(`./${name}`, import.meta.url), { cache: "no-cache" });
        if (!response.ok) throw new Error(`${name} answered ${response.status}.`);
        return response.json();
      };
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

  /** The public list: the same cards anybody can read on the page. */
  publicList() {
    const { key, name, short, prefix, rules, replyDays, updated, areas, madeUp } = this.about;
    return { v: CARD_VERSION, desk: key, name, short, prefix, rules, replyDays, updated, areas, madeUp: Boolean(madeUp), table: toTable(this.homes) };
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

  /** Homes that fit a few simple wishes. Something not stated on a card does not match. */
  findHomes({ beds, no_steps, area, rent_max, pets, outside } = {}) {
    const slug = this.areaSlug(area);
    if (area && !slug) return { ok: false, reason: `There is no area called ${area}. We have ${Object.values(this.about.areas).join(", ")}.` };
    const found = this.homes.filter(({ home }) => (beds === undefined || home.beds === beds)
      && (!no_steps || home.stairs === 0)
      && (!slug || home.area === slug)
      && (rent_max === undefined || (home.rent !== null && home.rent <= rent_max))
      && (!pets || home.pets === true)
      && (!outside || (home.outdoor !== null && home.outdoor !== "none")));
    return {
      ok: true,
      found: found.length,
      homes: found.slice(0, 8).map((card) => ({ home: card.id, is: homeLine(card, this.about.areas), wants: wantsLine(card, this.about.areas) })),
      ids: found.map((card) => card.id),
    };
  }

  areaSlug(area) {
    const text = String(area ?? "").trim().toLowerCase();
    return Object.entries(this.about.areas).find(([slug, label]) => slug === text || label.toLowerCase() === text)?.[0];
  }

  /**
   * Would this household take that home, although its card does not say so? The answer
   * comes from what the household told its landlord it could live with, and never says why.
   * On a desk without a server these answers lie in flex.json, which anybody can open.
   */
  askHousehold({ home, beds = null, stairs = null, lift = null, area = null, rent = null, pets = null, outdoor = null }) {
    const card = this.home(home);
    if (!card) return { ok: false, reason: `We have no home with the number ${home}.` };
    const offered = { beds, stairs, lift, area: area === null ? null : this.areaSlug(area) ?? area, rent, pets, outdoor };
    const other = blankCard("OTHER", "");
    Object.assign(other.home, offered);
    const wrong = checkMove(card, other).filter((check) => check.ok === false && check.topic !== "rules").map((check) => check.topic);
    const answers = wrong.map((topic) => this.standingAnswer(card, topic, offered));
    let answer = "yes";
    let says = "Yes. That already fits the card.";
    if (answers.some((one) => !one)) {
      answer = "no_answer";
      says = "We have no standing answer on that. We would have to phone them.";
    } else if (answers.some((one) => !one.yes)) {
      answer = "no";
      says = answers.find((one) => !one.yes).says;
    } else if (answers.length) says = answers.map((one) => one.says).join(" ");
    const result = { home: card.id, answer, says };
    return {
      ok: true,
      ...result,
      sly_data: { desk_answer: { desk: this.about.key, name: this.about.short, ...result, topics: wrong, offered, at: new Date().toISOString() } },
    };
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
    const { name, kind, ruleWords, replyDays, contact, madeUp } = this.about;
    return {
      ok: true,
      landlord: name,
      kind,
      rules: ruleWords,
      answer_within_days: replyDays ?? "This noticeboard is not a landlord. Each home's own landlord decides.",
      contact: Object.keys(contact || {}).length ? contact : "This desk has not said how to reach it.",
      ...(madeUp ? { note: "This landlord is made up for a demo. The phone number and the address do not work." } : {}),
    };
  }

  /**
   * Check a ring that somebody wants to hand in. Every signature is checked again here:
   * the desk does not take the calling page's word for it.
   */
  async checkRing(papers, code) {
    const ring = papers?.ring;
    if (!ring || !Array.isArray(ring.moves)) return { ok: false, reason: "No ring came with this request. Put a ring to everyone first." };
    const real = await ringCode(ring);
    if (String(code || real).trim().toUpperCase() !== real) return { ok: false, reason: `The papers are for ring ${real}, not ${code}.` };
    const checked = await checkPapers(papers);
    if (checked.problems.length) return { ok: false, reason: checked.problems[0] };
    if (checked.missing.length) return { ok: false, reason: `Not everybody has said yes yet: ${checked.missing.join(", ")}.` };
    const ours = ring.moves.find((move) => this.home(move.from));
    if (!ours) return { ok: false, reason: `None of the homes in ring ${real} is on our list.` };
    return { ok: true, code: real, signed: checked.signed.length, leaving: ours, coming: ring.moves.find((move) => move.to === ours.from) };
  }

  /** The receipt for a checked ring. How the ring itself gets here is in bridge/delivery.js. */
  receiptFor(check, now = new Date()) {
    const { key, prefix, replyDays, name } = this.about;
    return {
      desk: key,
      name,
      reference: `${prefix}-${now.getUTCFullYear()}-${check.code.replace("-", "").slice(0, 5)}`,
      code: check.code,
      received: now.toISOString().slice(0, 10),
      reply_by: replyDays ? new Date(now.getTime() + replyDays * DAY).toISOString().slice(0, 10) : null,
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
