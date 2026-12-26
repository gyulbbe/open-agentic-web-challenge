// The questions the page asks before anything leaves it. Each says who gets what, in the
// exact words, and closing a question always means no.

import { h } from "../dom.js";
import { moreBelow } from "../more-below.js";
import { countWord } from "../numbers.js";
import { inline } from "./words.js";

export class Dialogs {
  /**
   * @param {{explainVisit?:(info:object)=>{goes:string, not:string}, describe?:(item:object)=>object, beside?:()=>Node[]}} options
   *   `explainVisit` says what a visited site gets and what it does not. `describe` turns
   *   an action into {title, text, details, yes, no, onNo}, or {refusal} when it cannot
   *   run. It may return a promise. `onNo` runs when somebody presses no, and not when they
   *   close the question. `beside` answers what the visitor has asked together with their
   *   yes. They read that before they decide.
   */
  constructor({ explainVisit, describe, beside } = {}) {
    this.explainVisit = explainVisit || (() => ({ goes: "These words, and nothing else.", not: "Anything else in this chat." }));
    this.describe = describe || (() => null);
    this.beside = () => { const words = beside?.() ?? []; return words.length ? h("div", { class: "space-y-2 border-l-4 border-accent pl-3" }, words) : null; };
  }

  /**
   * Show one question and wait for the answer.
   *
   * @returns {Promise<string>} the pressed button's value, or "" when it was closed
   */
  static ask({ title, body, buttons, wide = false }) {
    const back = document.activeElement;
    const id = `question-${crypto.randomUUID()}`;
    const heading = h("h2", { id, class: "font-display text-2xl leading-tight", tabindex: "-1", autofocus: true }, inline(title));
    // The answers stay in sight when a long question has to scroll.
    const answers = h("div", { class: "sticky -bottom-6 -mx-6 -mb-6 flex flex-wrap gap-3 bg-panel px-6 pt-2 pb-6 max-sm:gap-2" }, buttons.map(({ value, label, quiet, onclick, ready }) => {
      const button = h("button", { value, class: `max-sm:px-2 ${quiet ? "button-quiet" : "button"}`, onclick }, label);
      ready?.(button);
      return button;
    }));
    const dialog = h("dialog", { class: `sheet ${wide ? "max-w-2xl" : "max-w-xl"}`, "aria-labelledby": id },
      h("form", { method: "dialog", class: "space-y-4" }, heading, body, answers));
    answers.append(moreBelow(dialog, "bottom-full").sign);
    document.body.append(dialog);
    dialog.showModal();
    heading.focus();
    return new Promise((resolve) => {
      dialog.addEventListener("close", () => {
        dialog.remove();
        if (back?.isConnected) back.focus();
        resolve(dialog.returnValue);
      });
    });
  }

  /** Ask about visits to other sites. Returns the ones the visitor allowed. */
  async askVisits(visits) {
    const boxes = new Map();
    const explained = visits.map((visit) => this.explainVisit(visit));
    const alike = explained.every(({ goes, not }) => goes === explained[0].goes && not === explained[0].not);
    const terms = ({ goes, not }) => h("dl", { class: "grid grid-cols-[auto_1fr] gap-x-4 gap-y-1" },
      h("dt", { class: "font-bold" }, "They get"), h("dd", {}, goes),
      h("dt", { class: "font-bold" }, "They do not get"), h("dd", {}, not));
    const list = h("ul", { class: "divide-y divide-line border-y-2 border-ink" }, visits.map((visit, i) => {
      const box = h("input", { type: "checkbox", name: "visit", checked: true, class: "size-5 mt-1 shrink-0 accent-accent" });
      boxes.set(visit, box);
      return h("li", {}, h("label", { class: "flex gap-3 py-3 cursor-pointer" }, box,
        h("span", { class: "min-w-0" },
          h("span", { class: "block font-bold" }, visit.peerLabel),
          h("span", { class: "block font-mono text-xs text-soft wrap-anywhere" }, visit.peerOrigin.split("/").map((part, i) => (i ? ["/", h("wbr"), part] : part))),
          h("span", { class: "block mt-1 wrap-anywhere" }, `“${visit.requestText}”`))), alike ? null : h("div", { class: "pb-3 pl-8 text-sm" }, terms(explained[i])));
    }));
    const one = visits.length === 1;
    // The button says how many visits it allows. Without a single one there is nothing to allow.
    const counts = (button) => {
      const show = () => {
        const allowed = visits.filter((visit) => boxes.get(visit).checked).length;
        button.disabled = !allowed;
        button.textContent = one ? "Allow this visit" : allowed === visits.length || !allowed ? "Allow these visits" : `Allow ${countWord(allowed)} visit${allowed === 1 ? "" : "s"}`;
      };
      for (const box of boxes.values()) box.addEventListener("change", show);
      show();
    };
    const answer = await Dialogs.ask({
      title: one ? `May the assistant ask ${visits[0].peerLabel}?` : `May the assistant knock on ${visits.length} doors?`,
      body: [this.beside(), list, alike ? terms(explained[0]) : null],
      buttons: [{ value: "yes", ready: counts }, { value: "", label: "Not now", quiet: true }],
    });
    return answer === "yes" ? visits.filter((visit) => boxes.get(visit).checked) : [];
  }

  /** Ask before an action that cannot be taken back. True only for a clear yes. */
  async confirm(items) {
    for (const item of items) {
      const about = await this.describe(item) || { title: `Run ${item.action.replaceAll("_", " ")}?`, text: item.description, yes: "Yes, do it", no: "No" };
      if (about.refusal) throw new Error(about.refusal);
      const exact = h("details", { class: "text-sm", open: !about.details },
        h("summary", { class: "cursor-pointer" }, "Exactly what runs"),
        h("pre", { class: "mt-2 p-3 bg-sunk whitespace-pre-wrap break-all font-mono text-xs" }, `${item.action} on ${item.origin}\n${JSON.stringify(item.arguments, null, 2)}`));
      const answer = await Dialogs.ask({
        title: about.title,
        body: [this.beside(), h("p", {}, inline(about.text)), about.details || null, exact],
        buttons: [{ value: "yes", label: about.yes }, { value: "no", label: about.no, quiet: true }],
        wide: Boolean(about.details),
      });
      if (answer === "no") about.onNo?.();
      if (answer !== "yes") return false;
    }
    return true;
  }

  /** Open another site's own window. Browsers allow that only during a click. */
  openWindow({ url, origin, brand, signal }) {
    const { host } = new URL(origin);
    return new Promise((resolve, reject) => {
      let popup = null;
      const blocked = h("p", { class: "text-warn font-bold", role: "alert", hidden: true }, "Your browser blocked the window. Allow pop-ups for this page, then press the button again.");
      Dialogs.ask({
        title: `${brand || host} finishes this in its own window`,
        body: [
          h("p", {}, `The next step belongs to ${brand || host}. What you type there goes to them. This page and its assistant only get their answer.`),
          h("p", { class: "font-mono text-sm break-all" }, host),
          blocked,
        ],
        buttons: [
          {
            value: "open",
            label: "Open their window",
            onclick: (event) => {
              popup = window.open(url, "_blank", "popup,width=620,height=820");
              if (!popup) { event.preventDefault(); blocked.hidden = false; }
            },
          },
          { value: "", label: "Not now", quiet: true },
        ],
      }).then(() => (popup ? resolve(popup) : reject(new Error("The visitor did not open the window. Nothing was handed in."))));
      signal?.addEventListener("abort", () => document.querySelector("dialog[open]")?.close(), { once: true });
    });
  }
}
