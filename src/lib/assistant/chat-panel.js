// The conversation: what the visitor and the assistant say, and in one plain line what the
// agents are doing right now.

import { h } from "../dom.js";
import { moreBelow } from "../more-below.js";
import { count } from "../numbers.js";
import { paidOne } from "./provider.js";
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
    this.onSettings = onSettings;
    /** The message that got no answer, because the visitor's provider refused or broke off. */
    this.unanswered = "";
    /** The questions for a next step with which answers have ended so far (see endLightly). */
    this.endings = new Set();
    this.log = h("div", { class: "chat-log", role: "log", "aria-live": "polite", "aria-label": `Conversation with ${name}`, tabindex: "0" });
    this.more = moreBelow(this.log, "bottom-0");
    // Without words this line takes no room, and is still there for a screen reader.
    this.status = h("p", { class: "min-h-6 text-sm text-soft flex items-center gap-2 empty:-mt-3 empty:min-h-0", role: "status" });
    this.hints = h("div", { class: "flex flex-wrap gap-2" });
    this.input = h("textarea", { class: "chat-input", name: "message", autocomplete: "off", rows: "2", maxlength: "4000", placeholder, "aria-label": `Message to ${name}`, "data-agent-check": "input" });
    this.button = h("button", { type: "submit", class: "button self-end", "data-agent-check": "send" }, "Send");
    this.voice = h("button", { type: "button", class: "voice-label", onclick: onSettings });
    const form = h("form", { class: "flex gap-2 items-stretch" }, this.input, this.button);
    form.addEventListener("submit", (event) => { event.preventDefault(); this.send(this.input.value); });
    this.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); this.send(this.input.value); }
    });
    root.append(h("div", { class: "relative flex min-h-0 grow flex-col" }, this.log, this.more.sign), this.status, this.hints, form, onSettings ? this.voice : "");
    // Suggestions below the log make it smaller. Keep its last line in sight all the same,
    // but leave a visitor alone who has scrolled back to read.
    this.log.addEventListener("scroll", () => {
      const { scrollHeight, scrollTop, clientHeight } = this.log;
      if (scrollHeight - scrollTop - clientHeight < 60) this.reading = false;
      else if (Math.abs(scrollTop - this.placed) > 2) this.reading = true;
    });
    new ResizeObserver(() => { if (!this.reading && this.log.childElementCount > 1) this.toEnd(); }).observe(this.log);
    const hello = this.add("them", greeting(true));
    room.addEventListener("ready", () => {
      this.showVoice();
      if (this.log.childElementCount === 1) hello.replaceChildren(...words(greeting(room.isDemo), knows));
      // With another model there are other ways on.
      if (this.ways?.isConnected) this.offer(this.ways.parentElement);
    });
    room.addEventListener("busy", () => this.setBusy(true));
    room.addEventListener("idle", () => this.setBusy(false));
    room.addEventListener("pause", ({ detail: { host, seconds } }) => this.setStatus(seconds ? `${host} is busy. The agents go on in ${count(seconds, "second")}.` : "The agents go on"));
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
    this.more.look();
  }

  /** Empty the conversation, for somebody who begins anew. What the page said first stays, and nobody can send the last person's words once more. */
  clear() {
    this.unanswered = "";
    this.dropWays();
    this.log.replaceChildren(this.log.firstElementChild);
    this.question = null;
    this.endings.clear();
    this.toEnd();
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

  /** Say how a sign-in at a provider went, or where the messages go now. After a sign-in the page is a new one, and begins at its top. */
  connected(message) {
    this.offer(this.add("note", message));
    this.log.parentElement.scrollIntoView({ block: "nearest" });
  }

  /**
   * Show under a note what somebody can do about their model, as buttons. They go with the
   * next answer, because by then they would mean something else.
   */
  offer(note) {
    const { room, unanswered: text } = this;
    const paid = paidOne(room.setup);
    const again = async () => { if (text) await this.answer(text); };
    const ways = [
      paid && ["Use the paid one", async () => { await room.changeModel(paid.name); this.add("note", `Your messages now go to the model ${paid.name}.`); await again(); }],
      text && ["Try again", again],
      text && !room.isDemo && ["Forget the key, and use the demo voice", async () => { await room.useDemo(); await again(); }],
      text && !room.isDemo && this.onSettings && ["AI model settings", this.onSettings],
    ].filter(Boolean);
    this.dropWays();
    if (!ways.length) return;
    this.ways = h("div", { class: "mt-2 space-y-2" }, paid ? h("p", {}, paid.why) : null,
      h("div", { class: "flex flex-wrap gap-2" }, ways.map(([label, go]) => h("button", { type: "button", class: "chip", onclick: () => go() }, label))));
    note.append(this.ways);
    this.toEnd();
  }

  dropWays() {
    // A button that goes would take the keyboard's place on the page with it.
    if (this.ways?.contains(document.activeElement)) this.focus();
    this.ways?.remove();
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
    return this.answer(text);
  }

  /** Get the answer to a message that stands in the conversation. */
  async answer(text) {
    this.unanswered = "";
    this.dropWays();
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
          this.more.look();
        } else {
          // What the front agent said before it used a tool was only a thought on the way.
          if (event.type === "tool.started") written = "";
          const line = this.say(event);
          if (line) this.setStatus(line);
        }
      });
      bubble.hidden = false;
      bubble.replaceChildren(...words(result.text || "Done.", this.knows));
      this.endLightly(bubble);
      // Models sometimes write that something is done when they have done nothing. Code knows.
      if (!result.tools) bubble.append(h("p", { class: "mt-2 text-sm text-soft", lang: "en" }, "These are words only: no tool was used, so nothing was asked, sent or changed."));
      this.onAnswer?.(result, bubble);
      return result;
    } catch (error) {
      bubble.remove();
      const note = this.add("note", ChatPanel.explain(error));
      if (!this.room.isDemo) { this.unanswered = text; this.offer(note); }
      this.onError?.(error);
      return null;
    } finally {
      if (!this.reading) this.toEnd();
    }
  }

  /**
   * Somebody who asks this and that gets the question for their next step after every answer.
   * From the second time on it stands there in small print.
   */
  endLightly({ children: { length }, lastElementChild: end }) {
    if (length < 2 || end.localName !== "p") return;
    if (this.endings.has(end.textContent)) end.classList.add("text-sm", "text-soft");
    this.endings.add(end.textContent);
  }

  /**
   * What went wrong, for the visitor. The runtime's messages say already what a provider
   * answered, and what to do about it. An answer that breaks off has only the browser's words,
   * and what the runtime says about an address where nobody answers is for whoever runs it.
   */
  static explain(error) {
    const why = String(error?.message || error).replace("⚙ ", "");
    if (error?.code === "LLM_NETWORK_ERROR") return `Nothing answers at ${/ router at (\S+?)\.?(?:\s|$)/.exec(why)?.[1] ?? "your provider's address"}. Are you online, and is the address right? You see it under AI model settings.\n\nFor whoever runs that service: ${why}`;
    const broken = /^(?:network error|load failed|error in input stream|(?:the )?network connection was lost)\.?$/i.test(why);
    return `That did not work. ${broken ? "The connection broke off in the middle of an answer. Please try again." : why}`;
  }
}
