// Runs the page's agent network with the agentic-web runtime, and keeps two promises the
// page makes: nobody contacts another site before the visitor has said so (visits.js), and a
// visitor's key goes from this browser straight to the provider they chose (key-store.js).

import { Engine, TraceBus } from "../../runtime/index.js";
import { OtariConnect } from "../../runtime/otari-connect.js";
import { OpenRouterConnect } from "../../runtime/openrouter-connect.js";
import { setActionWindowPrompt } from "../../runtime/action-transport.js";
import { DemoVoice } from "./demo-voice.js";
import { KeyStore } from "./key-store.js";
import { withNote, withoutNote } from "./page-note.js";
import { isThisComputer, Patience } from "./provider.js";
import { forgive } from "./small-models.js";
import { Visits } from "./visits.js";

const TRANSLATE = "Translate the user's message into English. Write the translation and nothing else. Never answer the message.";
/** In milliseconds. A small model on a home computer needs 200. */
const TRANSLATE_WITHIN = 6000;

export class EngineRoom extends EventTarget {
  /**
   * @param {{base:string, dialogs:object, roles:object[], note?:(text:string)=>Promise<string>, page?:{ownWords?:(didSomething:boolean)=>Promise<string>, speaksForItself?:boolean, lookUp?:{tool:string, args:object}|null, afterNo?:()=>Promise<string>}, memory?:number, goesAlong?:Function, comesBack?:Function}} options
   *   `base` is the folder with agent-manifest.json, `dialogs` asks the visitor (see
   *   dialogs.js), `roles` are the demo voice's scripts, `note` makes the line that the page
   *   adds under each message (see page-note.js), and `memory` is how many of the latest
   *   messages the front agent gets to see again. `page` knows what the page says itself: its
   *   "ownWords" when a model used no tool twice or has no words left, and more for small models
   *   (see small-models.js). `goesAlong` and `comesBack` say what may pass on a visit to another
   *   site besides words (see visits.js).
   */
  constructor({ base, dialogs, roles = [], note = async () => "", page = {}, memory = Infinity, goesAlong, comesBack }) {
    super();
    this.base = base.replace(/\/$/, "");
    this.dialogs = dialogs;
    this.visits = new Visits({ dialogs, goesAlong, comesBack, onSent: (visit) => this.emit("sent", visit) });
    this.note = note;
    this.page = page;
    this.memory = memory;
    this.voice = new DemoVoice(roles);
    this.engine = null;
    this.stream = null;
    this.isBusy = false;
  }

  /** Load the network. `opening` lets others wait for it. */
  open() {
    this.opening = this.load();
    return this.opening;
  }

  /** Finishes a provider sign-in first, when this tab started one. */
  async load() {
    this.voice.install();
    const signedIn = (await OpenRouterConnect.finish()) || (await OtariConnect.finish());
    if (signedIn?.status === "connected") KeyStore.settle();
    const start = () => this.start(KeyStore.load());
    // Twice, because the host may have a bad moment. But a browser asks only once for a module
    // that it could not import. Then the page has to load itself again (see again.js).
    await start().catch(start).catch((error) => {
      if (error instanceof TypeError) dispatchEvent(new Event("file-lost"));
      throw error;
    });
    return signedIn?.status === "connected" ? { ...signedIn, message: `Connected. ${this.connection}` } : signedIn;
  }

  /** Where the visitor's messages go now, and what becomes of the key. */
  get connection() {
    const { router, model } = this.setup;
    return `Your messages now go to ${new URL(router).host}, to the model ${model}. The key ${KeyStore.isKept ? "stays in this browser until you forget it" : "is gone when you close this tab"}. You can change that under AI model settings.`;
  }

  async start({ key = "", router = "", model = "" } = {}) {
    const engine = new Engine({
      originUrl: this.base,
      trace: new TraceBus(),
      sandboxWorkerUrl: `${this.base}/runtime/sandbox-worker.js`,
      byokKey: key,
      routerOverride: router,
      modelOverride: model,
    });
    engine.onActionConfirm = (items) => this.dialogs.confirm(items);
    setActionWindowPrompt((request) => this.visits.openWindow(request));
    this.visits.guard(engine);
    const patience = new Patience((refusal, seconds) => {
      this.refusal = refusal;
      this.emit("pause", { host: new URL(router).host, seconds });
    });
    // Another site's agents think with the visitor's model too, through a client of their own.
    const { _compile: compile } = engine;
    engine._compile = async (...args) => {
      const compiled = await compile.apply(engine, args);
      patience.teach(compiled.llm);
      return compiled;
    };
    await engine.loadTop();
    // Without a provider's address the runtime would send a key to one of its own choice.
    if (key && engine.userRouter.baseUrl !== router.replace(/\/$/, "")) throw new Error("That address does not belong to a provider of models. Your key was not sent anywhere.");
    forgive(engine.top.llm, new Set(engine.top.network.config.tools.map((one) => one.name)), this.page);
    this.setup = { key, router, model };
    this.engine = engine;
    this.emit("ready");
  }

  /** Load the network again, when the page's tools have changed. The conversation goes on. */
  async reload() {
    const { history } = this.engine;
    await this.start(this.setup);
    this.engine.history = history;
  }

  /** True while a script answers instead of a model. */
  get isDemo() {
    return this.engine?.top?.llm?.mock === true;
  }

  /** True when the visitor's own model runs on this computer, as with Ollama. Mostly it is a small one then. */
  get isLocal() {
    return Boolean(this.setup?.router) && isThisComputer(new URL(this.setup.router).hostname);
  }

  /** Use the visitor's own model. `keep` stores the key in this browser after the tab closes. */
  async useOwnModel({ key, router, model, keep = false }) {
    await this.start({ key, router, model });
    KeyStore.save({ key, router, model }, keep);
  }

  /** Another model from the same provider, with the same key. The conversation goes on. */
  async changeModel(model) {
    const { history } = this.engine;
    await this.useOwnModel({ ...this.setup, model, keep: KeyStore.isKept });
    this.engine.history = history;
  }

  /** Go back to the script and forget the key, in this tab and in this browser. */
  async useDemo() {
    KeyStore.forget();
    await this.start();
  }

  /**
   * Send one message and report what happens on the way to `onEvent`. On a page that adds a
   * line to each message, every message needs a tool. Small models skip it now and then and
   * make something up or say their last answer again. So an answer without a tool is thrown
   * away once, and the second try does not see the earlier messages it could copy. When that
   * one uses no tool either, the page speaks for itself. So it does when an agent has used its
   * tools and then says nothing at all.
   */
  async ask(text, onEvent = () => {}) {
    this.visits.forget();
    this.isBusy = true;
    this.steered = false;
    this.refusal = null;
    this.emit("busy");
    try {
      const note = await this.note(text);
      const before = this.engine.history.slice(-this.memory);
      this.engine.history = [...before];
      const first = await this.spoken(await this.turn(text, note, onEvent), note);
      if (!note || first.tools || this.steered || this.isDemo) return first;
      this.engine.history = [];
      const second = await this.spoken(await this.turn(text, `Your first answer used no tool, so the page threw it away. ${note}`, onEvent), note, true);
      this.engine.history = [...before, ...this.engine.history];
      return second;
    } finally {
      this.stream = null;
      this.isBusy = false;
      this.emit("idle");
    }
  }

  /**
   * What the visitor has written, in English, from the model that is about to answer them. ""
   * when a script answers, when the model does not say it soon enough, or when it says much
   * more than that. Some models write down what they think first.
   */
  async inEnglish(text) {
    if (this.isDemo) return "";
    const { llm, network } = this.engine.top;
    const model = this.setup.model || network.config.llm_config.model_name;
    try {
      const { content } = await llm.chat({ model, messages: [{ role: "system", content: TRANSLATE }, { role: "user", content: text }], signal: AbortSignal.timeout(TRANSLATE_WITHIN) });
      const english = content.replace(/^[^]*<\/think>/, "").trim();
      return english.length > 3 * text.length + 100 ? "" : english;
    } catch { return ""; }
  }

  /** The same result, with the page's own words where an agent has none, or where its `last` try used no tool. */
  async spoken(result, note, last = false) {
    if (!note) return result;
    result.text = withoutNote(result.text);
    if (this.page.ownWords && (result.tools ? !result.text : last)) result.text = await this.page.ownWords(result.tools > 0);
    const said = this.engine.history.at(-1);
    if (said?.role === "assistant") said.content = result.text;
    return result;
  }

  /** Run the network once. The result says how many tools the front agent used. */
  async turn(text, note, onEvent) {
    const words = withNote(text, note);
    let result = { text: "" };
    let tools = 0;
    this.stream = this.engine.streamTurn(words);
    try {
      for await (const event of this.stream) {
        if (event.type === "tool.started") tools += 1;
        // Words before the first tool are a thought on the way, not an answer.
        if (note && !tools && event.type === "agent.output.delta") continue;
        onEvent(event);
        this.emit("event", event);
        if (event.type === "turn.completed") ({ result } = event);
      }
    } catch (error) {
      // When the time ran out in a pause that the provider asked for, the visitor should read that.
      throw error.name === "TimeoutError" && this.refusal ? this.refusal : error;
    } finally {
      // The page's line was true for this message only, so the history keeps none of it.
      for (const one of this.engine.history) if (one.content === words) one.content = text;
    }
    return { ...result, tools };
  }

  /** Add something while the agents are still working. False when it came too late. */
  steer(text) {
    const taken = Boolean(this.stream?.steer(text));
    this.steered ||= taken;
    return taken;
  }

  forget() {
    this.engine?.resetHistory();
  }

  /** The arguments and results of one tool call, for the activity view. */
  span(id) {
    return this.engine.trace.spans.get(id);
  }

  emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }
}
