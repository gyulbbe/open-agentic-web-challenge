// Runs the page's agent network with the agentic-web runtime, and keeps two promises the
// page makes: nobody contacts another site before the visitor has said so, and a visitor's
// key goes from this browser straight to the provider they chose.

import { Engine, TraceBus } from "../../runtime/index.js";
import { getSelectedByokProfile, loadTabByokSetup, saveTabByokSetup, upsertByokProfile, selectByokProfile } from "../../runtime/byok.js";
import { OtariConnect } from "../../runtime/otari-connect.js";
import { OpenRouterConnect } from "../../runtime/openrouter-connect.js";
import { setActionWindowPrompt } from "../../runtime/action-transport.js";
import { DemoVoice } from "./demo-voice.js";
import { withNote } from "./page-note.js";
import { forgive } from "./small-models.js";

/** Requests that arrive this close together are shown to the visitor on one sheet. */
const GATHER_MS = 90;

export class EngineRoom extends EventTarget {
  /**
   * @param {{base:string, dialogs:object, roles:object[], note?:(text:string)=>Promise<string>, ownWords?:()=>Promise<string>, memory?:number}} options
   *   `base` is the folder with agent-manifest.json, `dialogs` asks the visitor (see
   *   dialogs.js), `roles` are the demo voice's scripts, `note` makes the line that the page
   *   adds under each message (see page-note.js), `ownWords` is what the page says itself
   *   when a model used no tool twice, and `memory` is how many of the latest messages the
   *   front agent gets to see again
   */
  constructor({ base, dialogs, roles = [], note = async () => "", ownWords, memory = Infinity }) {
    super();
    this.base = base.replace(/\/$/, "");
    this.dialogs = dialogs;
    this.note = note;
    this.ownWords = ownWords;
    this.memory = memory;
    this.voice = new DemoVoice(roles);
    this.engine = null;
    this.stream = null;
    this.isBusy = false;
    this.pending = [];
    this.decided = new Map();
  }

  /** Load the network. Finishes a provider sign-in first, when this tab started one. */
  async open() {
    this.voice.install();
    const signedIn = (await OpenRouterConnect.finish()) || (await OtariConnect.finish());
    await this.start(loadTabByokSetup(getSelectedByokProfile()));
    return signedIn;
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
    engine.onConsent = (info) => this.decide(info);
    engine.onActionConfirm = (items) => this.dialogs.confirm(items);
    setActionWindowPrompt((request) => this.dialogs.openWindow(request));
    this.askBeforeEveryVisit(engine);
    await engine.loadTop();
    forgive(engine.top.llm, new Set(engine.top.network.config.tools.map((one) => one.name)));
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

  /** Use the visitor's own model. `keep` stores the key in this browser after the tab closes. */
  async useOwnModel({ key, router, model, keep = false }) {
    await this.start({ key, router, model });
    saveTabByokSetup({ key, router, model });
    if (keep) upsertByokProfile({ name: "My model", key, router, model });
  }

  /** Go back to the script and forget the key in this tab. */
  async useDemo() {
    saveTabByokSetup({ key: "", router: "", model: "" });
    selectByokProfile("");
    await this.start({});
  }

  /**
   * The runtime asks before it contacts another origin. Sites that share one origin, such
   * as two folders on the same GitHub Pages account, would be contacted without a word, so
   * the page asks about those as well, with the same sheet.
   */
  askBeforeEveryVisit(engine) {
    const { requestConsent, _makeCtx: makeContext } = engine;
    engine.requestConsent = (info, composition) => {
      this.pending.push(info);
      return requestConsent.call(engine, info, composition);
    };
    engine._makeCtx = (parts) => {
      const context = makeContext.call(engine, parts);
      const { resolveRemote } = context;
      context.resolveRemote = async (ref, chain, span) => {
        if (new URL(ref, `${this.base}/`).origin === new URL(this.base).origin) {
          const label = parts.network.linkLabels?.[ref] || ref;
          const args = engine.trace.spans.get(span)?.args || {};
          const info = { kind: "network", peerLabel: label, peerOrigin: ref.replace(/^https?:\/\//, "").replace(/\/[^/]*$/, ""), requestText: String(args.request ?? JSON.stringify(args)) };
          if (await engine.requestConsent(info, parts.composition) === "decline") throw new Error(`The visitor declined to contact ${label}. Continue without it.`);
        }
        return resolveRemote(ref, chain, span);
      };
      return context;
    };
  }

  /**
   * Ask the visitor about one visit. Visits the agents want at the same moment go on one
   * sheet, each with its exact words. An answer counts for this message only.
   */
  async decide(info) {
    const name = (one) => `${one.peerLabel}\n${one.requestText}`;
    if (!this.decided.has(name(info))) {
      await new Promise((resolve) => { setTimeout(resolve, GATHER_MS); });
      const asked = new Map([info, ...this.pending].filter((one) => !this.decided.has(name(one))).map((one) => [name(one), one]));
      const allowed = await this.dialogs.askVisits([...asked.values()]);
      for (const [key, one] of asked) this.decided.set(key, allowed.includes(one) ? "allow" : "decline");
      this.pending = [];
    }
    return this.decided.get(name(info));
  }

  /**
   * Send one message and report what happens on the way to `onEvent`. On a page that adds a
   * line to each message, every message needs a tool. Small models skip it now and then and
   * make something up or say their last answer again. So an answer without a tool is thrown
   * away once, and the second try does not see the earlier messages it could copy. When that
   * one uses no tool either, the page speaks for itself.
   */
  async ask(text, onEvent = () => {}) {
    this.pending = [];
    this.decided.clear();
    this.isBusy = true;
    this.steered = false;
    this.emit("busy");
    try {
      const note = await this.note(text);
      const before = this.engine.history.slice(-this.memory);
      this.engine.history = [...before];
      const first = await this.turn(text, note, onEvent);
      if (!note || first.tools || this.steered || this.isDemo) return first;
      this.engine.history = [];
      const second = await this.turn(text, `Your first answer used no tool, so the page threw it away. ${note}`, onEvent);
      const said = this.engine.history;
      if (!second.tools && this.ownWords) {
        second.text = await this.ownWords();
        if (said.at(-1)?.role === "assistant") said.at(-1).content = second.text;
      }
      this.engine.history = [...before, ...said];
      return second;
    } finally {
      this.stream = null;
      this.isBusy = false;
      this.emit("idle");
    }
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
        if (event.type === "turn.failed") throw new Error(event.error?.message || event.error || "The assistant stopped.");
      }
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
    this.engine.resetHistory();
  }

  /** The arguments and results of one tool call, for the activity view. */
  span(id) {
    return this.engine.trace.spans.get(id);
  }

  emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }
}
