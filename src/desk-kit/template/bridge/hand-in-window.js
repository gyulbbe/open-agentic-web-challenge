// The window in which a tenant hands a signed ring to their own landlord. It belongs to the
// landlord's site. The calling agent gets back a reference and a date, never what the tenant
// typed. When the two sites have different web addresses, the browser keeps them apart as well.

import { Desk } from "../desk-data.js";
import { dayWords, spanWords } from "../lib/dates.js";
import { fill, h } from "../lib/dom.js";
import { bedWords, NO_NUMBER } from "../lib/swap-card.js";
import { checkLink, letter, post, wayOf } from "./delivery.js";

/** The page that calls us waits so long for our answer. Then its runtime closes this window. */
const WAITS_MS = 180_000;

/** A line that says how long that is, and speaks up when little of it is left. */
function countdown() {
  const line = h("p", { class: "text-sm", role: "status" }, "This window waits for three minutes. After that you can start again.");
  for (const [seconds, words] of [[60, "One minute left."], [20, "20 seconds left."]]) {
    setTimeout(() => { line.textContent = words; line.className = "font-bold text-warn"; }, WAITS_MS - seconds * 1000);
  }
  return line;
}

export class HandInWindow {
  static definition(callers) {
    return {
      name: "hand_in_ring",
      description: "Take in a ring that every household has signed. Give its code. A window opens on this site, where the visitor checks the ring and types their own details, so never ask for them. Returns the reference and the date by which we answer, or ok false with a reason.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: callers,
      confirmsInWindow: true,
      timeoutMs: 300_000,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["code"],
        properties: { code: { type: "string", minLength: 4, maxLength: 12, description: "The ring's code, such as K7PQ-2MX4." } },
      },
      slyData: { reads: ["signed_ring"], writes: ["ring_receipt"] },
      execute: HandInWindow.start,
    };
  }

  static async start({ code }, { slyData, callerOrigin } = {}) {
    const desk = await Desk.load();
    const papers = slyData?.signed_ring;
    const check = await desk.checkRing(papers, code);
    if (!check.ok) return check;
    return new Promise((resolve) => HandInWindow.show({ desk, papers, check, caller: HandInWindow.host(callerOrigin), resolve }));
  }

  static host(origin) {
    try { return new URL(origin).host; } catch { return "another site"; }
  }

  static show(state) {
    const { desk, papers, check, caller } = state;
    const { about } = desk;
    state.clock = countdown();
    document.documentElement.lang = "en-GB";
    document.documentElement.dataset.theme = about.theme;
    document.title = `Hand in a ring: ${about.name}`;
    document.head.append(h("link", { rel: "stylesheet", href: new URL("../style.css", import.meta.url).href }), h("link", { rel: "icon", href: new URL("../icon.svg", import.meta.url).href }));
    const card = (id) => (papers.homes || []).find((one) => one.id === id);
    const line = (move) => {
      const home = card(move.to)?.home;
      const facts = home ? `: ${bedWords(home.beds)}, ${about.areas[home.area] || home.area}, £${home.rent}` : "";
      return h("li", { class: "py-2 flex gap-3 items-baseline" },
        h("span", { class: "font-mono font-bold" }, move.from), h("span", { "aria-hidden": "true" }, "→"), h("span", { class: "sr-only" }, "moves to"),
        h("span", {}, h("span", { class: "font-mono font-bold" }, move.to), facts),
        check.ours.includes(move.from) ? h("strong", { class: "ml-auto tag" }, "our tenant") : null);
    };
    const way = wayOf(about);
    const error = h("p", { class: "text-warn font-bold", role: "alert", hidden: true });
    const tell = (wrong) => { error.textContent = wrong; error.hidden = !wrong; };
    const name = h("input", { class: "field", name: "name", autocomplete: "off", required: true, maxlength: 80 });
    const tenancy = h("input", { class: "field", name: "tenancy", autocomplete: "off", required: true, maxlength: 30 });
    const honest = h("input", { type: "checkbox", name: "honest", class: "size-5 mt-0.5 shrink-0 accent-accent" });
    const box = h("main", { class: "mx-auto max-w-xl px-5 py-6 space-y-5 bg-paper text-ink" });
    const form = h("form", { class: "space-y-4", novalidate: true },
      h("label", { class: "block font-bold" }, "Your name", name),
      h("label", { class: "block font-bold" }, "Your tenancy number", tenancy),
      about.madeUp ? h("button", {
        // The word about money stays with whoever gives it.
        type: "button", class: "link", onclick: () => { name.value = "Made-up Tenant"; tenancy.value = `${about.prefix}/000/DEMO`; honest.focus(); },
      }, "This landlord is made up. Fill in made-up details") : null,
      h("label", { class: "flex gap-3" }, honest, h("span", {}, "Nobody in this ring has paid, or been asked for, money.")),
      error,
      h("div", { class: "flex flex-wrap gap-3 pt-1" },
        h("button", { type: "submit", class: "button" }, way === "email" ? "Write the email" : "Hand in this ring"),
        h("button", { type: "button", class: "button-quiet", onclick: () => HandInWindow.cancel(state, box) }, "Do not hand it in")));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const wrong = !name.value.trim() ? "Type your name." : !tenancy.value.trim() ? "Type your tenancy number." : !honest.checked ? "Tick the box about money, or do not hand it in." : "";
      tell(wrong);
      // A second press while the first one is still on its way must not bring the ring twice.
      if (wrong || state.sending) return;
      state.sending = true;
      HandInWindow[way](state, box, { name: name.value.trim(), tenancy: tenancy.value.trim() }).catch((failed) => tell(failed.message)).finally(() => { state.sending = false; });
    });
    form.addEventListener("input", () => tell(""));
    const goes = {
      demo: `${about.name} is made up, so nothing is sent. What you type is forgotten when this window closes.`,
      inbox: `Your name, your tenancy number and the signed ring go to ${about.name}.`,
      email: `Your own email program sends the ring to ${about.contact?.email}. Nothing goes anywhere before you press Send there.`,
    }[way];
    fill(box,
      h("header", { class: "border-b-4 border-accent pb-3" }, h("p", { class: "font-display text-xl" }, about.name), h("p", { class: "text-sm" }, about.kind)),
      h("h1", { class: "font-display text-3xl leading-tight", tabindex: "-1" }, `Hand in ring ${check.code}`),
      h("p", {}, `The assistant on ${caller} brought this ring. We checked its ${check.signed} signatures again just now, and each fits its own move.`),
      h("ol", { class: "divide-y divide-line border-y border-line" }, papers.ring.moves.map(line)),
      check.unlisted.map((id) => h("p", {}, `${id === NO_NUMBER ? `${id} is a home without a number` : `${id} is not on our public list`}. If it is yours, we find it by your tenancy number.`)),
      h("p", {}, `Everybody can move ${spanWords(papers.ring.window ?? {})}.${papers.ring.moves.every(({ from }) => desk.home(from)) ? "" : " We decide about our own homes only. The other households hand this ring in to their own landlords."}`),
      form,
      state.clock,
      h("p", { class: "text-sm" }, `${goes} The page that brought you here only gets our reference.`));
    document.body.className = "bg-paper";
    document.body.replaceChildren(box);
    box.querySelector("h1").focus();
  }

  // --- The three ways to the landlord ---------------------------------------------------

  static async demo(state, box) {
    HandInWindow.finish(state, box, state.desk.receiptFor(state.check));
  }

  static async inbox(state, box, tenant) {
    const { desk, papers, check } = state;
    const receipt = desk.receiptFor(check);
    await post(desk.about.inbox, { ...receipt, tenant, papers, check: await checkLink(papers, desk.page) });
    HandInWindow.finish(state, box, receipt);
  }

  /** Only the tenant knows whether the email has left, so the window asks. */
  static async email(state, box, tenant) {
    const { desk, papers, check } = state;
    const receipt = { ...desk.receiptFor(check), by: "email" };
    const { text, href } = letter(desk.about, { receipt, tenant, ring: papers.ring, link: await checkLink(papers, desk.page) });
    const mail = h("a", { class: "link", href }, "Open it again");
    const copy = h("button", { type: "button", class: "link", onclick: async () => { copy.textContent = await navigator.clipboard.writeText(text).then(() => "Copied", () => "Could not copy it"); } }, "Copy its text");
    fill(box, h("h1", { class: "font-display text-3xl leading-tight", tabindex: "-1" }, "Have you sent the email?"),
      h("p", {}, `It goes to ${desk.about.contact.email} and says everything we need. Your reference is ${receipt.reference}.`),
      h("p", {}, "No email program opened? ", mail, ", or: ", copy, "."),
      h("div", { class: "flex flex-wrap gap-3" }, h("button", { type: "button", class: "button", onclick: () => HandInWindow.finish(state, box, receipt) }, "Yes, it is sent"), h("button", { type: "button", class: "button-quiet", onclick: () => HandInWindow.cancel(state, box) }, "No, I leave it")),
      state.clock);
    box.querySelector("h1").focus();
    mail.click();
  }

  static finish(state, box, receipt) {
    Desk.remember(receipt);
    const mailed = receipt.by === "email";
    fill(box, h("h1", { class: "font-display text-3xl leading-tight" }, mailed ? "Thank you." : "Thank you. We have your ring."), h("p", {}, `Your reference is ${receipt.reference}. This window closes now.`));
    state.resolve({
      ok: true,
      reference: receipt.reference,
      answer_by: receipt.reply_by ?? "Each home's own landlord answers.",
      // Finished sentences, because a model that words this itself may turn "taken in" into "accepted".
      say: `${mailed ? `Your email brings ring ${receipt.code} to ${receipt.name}` : `${receipt.name} has ring ${receipt.code} now`}. The reference is ${receipt.reference}. It has not agreed to it yet: ${receipt.reply_by ? `it answers by ${dayWords(receipt.reply_by)}` : "each home's own landlord decides"}.`,
      // A site that knows this word passes "say" on as it stands, without asking a model to repeat it.
      final: true,
      sly_data: { ring_receipt: receipt },
    });
  }

  static cancel(state, box) {
    fill(box, h("h1", { class: "font-display text-3xl leading-tight" }, "Nothing was handed in."), h("p", {}, "This window closes now."));
    state.resolve({ ok: false, reason: "The visitor chose not to hand the ring in. Nothing was sent." });
  }
}
