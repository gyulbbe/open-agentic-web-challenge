// The conversation: what the visitor and the assistant say, and in one plain line what the
// agents are doing right now.

import { h } from "../dom.js";
import { words } from "./words.js";

export class ChatPanel {
  /**
   * @param {HTMLElement} root where the chat goes
   * @param {{room:object, name:string, greeting:(isDemo:boolean)=>string, placeholder?:string, say?:(event:object)=>string, language?:()=>string, knows?:(url:URL)=>boolean, onSettings?:Function}} options
   *   `greeting` may promise only what a script or a model can keep. `say` puts an event
   *   into words, or returns "" to stay quiet. `language` is the code of the language that
   *   the visitor writes, so a screen reader can pronounce the answers. `knows` tells to which
   *   other sites a message may link (see words.js).
   */
  constructor(root, { room, name, greeting, placeholder = "Write a message", say = () => "", language = () => "en", knows, onSettings }) {
    this.room = room;
    this.say = say;
    this.language = language;
    this.knows = knows;
    this.name = name;
    this.log = h("div", { class: "chat-log", role: "log", "aria-live": "polite", "aria-label": `Conversation with ${name}`, tabindex: "0" });
    this.status = h("p", { class: "min-h-6 text-sm text-soft flex items-center gap-2", role: "status" });
    this.hints = h("div", { class: "flex flex-wrap gap-2" });
    this.input = h("textarea", { class: "chat-input", rows: "2", maxlength: "4000", placeholder, "aria-label": `Message to ${name}`, "data-agent-check": "input" });
    this.button = h("button", { type: "submit", class: "button self-end", "data-agent-check": "send" }, "Send");
    this.voice = h("button", { type: "button", class: "voice-label", onclick: onSettings });
    const form = h("form", { class: "flex gap-2 items-stretch" }, this.input, this.button);
    form.addEventListener("submit", (event) => { event.preventDefault(); this.send(this.input.value); });
    this.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); this.send(this.input.value); }
    });
    root.append(this.log, this.status, this.hints, form, onSettings ? this.voice : "");
    // Suggestions below the log make it smaller. Keep its last line in sight all the same,
    // but leave a visitor alone who has scrolled back to read.
    this.log.addEventListener("scroll", () => {
      const { scrollHeight, scrollTop, clientHeight } = this.log;
      if (scrollHeight - scrollTop - clientHeight < 60) this.reading = false;
      else if (Math.abs(scrollTop - this.placed) > 2) this.reading = true;
    });
    new ResizeObserver(() => { if (!this.reading && this.log.childElementCount > 1) this.toEnd(); }).observe(this.log);
    const hello = this.add("them", greeting(true));
    room.addEventListener("ready", () => { this.showVoice(); if (this.log.childElementCount === 1) hello.replaceChildren(...words(greeting(room.isDemo), knows)); });
    room.addEventListener("busy", () => this.setBusy(true));
    room.addEventListener("idle", () => this.setBusy(false));
  }

  showVoice() {
    this.voice.replaceChildren(
      h("span", { class: `size-2.5 rounded-full ${this.room.isDemo ? "bg-soft" : "bg-good"}`, "aria-hidden": "true" }),
      this.room.isDemo ? "Demo voice: a script, no AI. Use a real model" : `Your model: ${this.room.setup.model || "the site's suggestion"}. Change`,
    );
  }

  /** Somebody can be faster than a slow connection. What they send waits for the agents. */
  async early() {
    this.isEarly = true;
    this.setStatus("One moment. The agents are still loading.");
    await this.room.opening?.catch(() => {});
    this.isEarly = false;
    this.setStatus("");
  }

  setBusy(busy) {
    this.log.setAttribute("aria-busy", String(busy));
    if (!busy) this.setStatus("");
  }

  setStatus(text) {
    if (this.status.textContent === text) return;
    this.status.replaceChildren(...(text ? [h("span", { class: "working", "aria-hidden": "true" }), text] : []));
  }

  /** Offer ready-made messages as buttons. `states` are the ones that say something about the visitor. */
  suggest(list, states = []) {
    this.hints.replaceChildren(...list.map((text) => h("button", { type: "button", class: "chip", onclick: () => { this.focus(); this.send(text, { own: false, states: states.includes(text) }); } }, text)));
  }

  /** Go to the conversation. A pressed suggestion disappears, and would take the keyboard's place on the page with it. */
  focus() {
    this.log.focus({ preventScroll: true });
  }

  /** Go to the end of the conversation, but not past the visitor's last message: a long answer is read from its beginning. */
  toEnd() {
    const { log, question } = this;
    const start = question ? log.scrollTop + question.getBoundingClientRect().top - log.getBoundingClientRect().top - 8 : Infinity;
    log.scrollTop = Math.min(log.scrollHeight, start);
    this.placed = log.scrollTop;
    this.reading = false;
  }

  /** Add one message and scroll to it. */
  add(who, content) {
    const bubble = h("div", { class: who === "me" ? "bubble-me" : who === "note" ? "bubble-note" : "bubble-them" });
    if (typeof content === "string") bubble.append(...words(content, this.knows));
    else bubble.append(content);
    this.log.append(bubble);
    if (who !== "them") this.question = who === "me" ? bubble : null;
    this.toEnd();
    return bubble;
  }

  /**
   * Send one message. While the agents work, it reaches them as an addition.
   *
   * @param {string} raw the message
   * @param {{own?:boolean, states?:boolean}} options `own` is false when a button wrote it, so
   *   nobody takes the words for something the visitor said about themselves. With `states`
   *   the button does say something about them, such as "I could manage 1 flight of stairs."
   */
  async send(raw, { own = true, states = false } = {}) {
    const text = String(raw).trim();
    if (!text || this.isEarly) return null;
    if (!this.room.engine) await this.early();
    if (!this.room.engine) return null;
    this.input.value = "";
    const question = this.add("me", text);
    if (own || states) this.onSaid?.(text, own);
    if (own) question.lang = this.language();
    if (this.room.isBusy) {
      // The answer still to come is an answer to this message too, so it stands below it.
      if (this.room.steer(text)) this.log.append(this.coming);
      else this.add("note", "That came just too late. Send it again.");
      this.toEnd();
      return null;
    }
    const bubble = this.add("them", "");
    this.coming = bubble;
    bubble.hidden = true;
    // The demo voice knows English only.
    bubble.lang = this.room.isDemo ? "en" : this.language();
    let written = "";
    try {
      const result = await this.room.ask(text, (event) => {
        if (event.type === "agent.output.delta" && event.visibility === "user") {
          written += event.delta;
          bubble.hidden = !written.trim();
          bubble.replaceChildren(...words(written, this.knows));
          if (!this.reading) this.toEnd();
        } else {
          // What the front agent said before it used a tool was only a thought on the way.
          if (event.type === "tool.started") written = "";
          const line = this.say(event);
          if (line) this.setStatus(line);
        }
      });
      bubble.hidden = false;
      bubble.replaceChildren(...words(result.text || "Done.", this.knows));
      // Models sometimes write that something is done when they have done nothing. Code knows.
      if (!result.tools) bubble.append(h("p", { class: "mt-2 text-sm text-soft", lang: "en" }, "These are words only: no tool was used, so nothing was asked, sent or changed."));
      this.onAnswer?.(result);
      return result;
    } catch (error) {
      bubble.remove();
      this.add("note", ChatPanel.explain(error));
      this.onError?.(error);
      return null;
    } finally {
      if (!this.reading) this.toEnd();
    }
  }

  /**
   * What went wrong, for the visitor. The runtime's messages say already what a provider
   * answered, and what to do about it. An answer that breaks off has only the browser's words.
   */
  static explain(error) {
    const why = String(error?.message || error).replace("⚙ ", "");
    const broken = /^(?:network error|load failed|error in input stream|(?:the )?network connection was lost)\.?$/i.test(why);
    return `That did not work. ${broken ? "The connection broke off in the middle of an answer. Please try again." : why}`;
  }
}
