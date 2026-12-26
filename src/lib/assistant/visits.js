// What may pass between this page and the agents of other sites. Before every visit the
// visitor sees its exact address, its exact words and what goes along with them. Nothing
// else passes then, in either direction.

import { argsToText } from "../../runtime/runner.js";

/** Requests that arrive this close together are shown to the visitor on one sheet. */
const GATHER_MS = 90;
/** Nobody waits longer than this for another site to open its door. */
const PATIENCE_MS = 20_000;

const pick = (data, names) => Object.fromEntries(names.filter((name) => Object.hasOwn(data, name)).map((name) => [name, data[name]]));

/**
 * Does another site's network stay at home? It may think with its own agents and use the
 * actions of its own site. One that would call a third site itself is not run, because
 * nobody has asked the visitor about that one.
 */
export const staysHome = (network) => network.config.tools.every(({ tools = [] }) => tools.every((ref) => {
  const { kind, spec } = network.classifyTool(ref);
  return kind === "agent" || kind === "missing" || (kind === "toolbox" && String(spec.toolbox).startsWith("website_") && !spec.args);
}));

/** Wait for something as long as `left()` still gives it some milliseconds. */
function inTime(promise, left, message) {
  let timer;
  const late = new Promise((_, reject) => {
    const look = () => { const ms = left(); if (ms > 0) timer = setTimeout(look, ms); else reject(new Error(message)); };
    look();
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

/** Settles when a window has been closed. */
const untilClosed = (popup) => new Promise((resolve) => {
  const timer = setInterval(() => { if (popup.closed !== false) { clearInterval(timer); resolve(); } }, 300);
});

export class Visits {
  /**
   * @param {{dialogs:object, goesAlong?:(visit:object)=>string[], comesBack?:(visit:object, data:object)=>object, onSent?:(visit:object)=>void}} options
   *   `goesAlong` names the private data that a visit takes along besides its words.
   *   `comesBack` picks from the data that the other site hands back what the page takes.
   *   Without them only words go either way. `onSent` hears of every visit that is made.
   */
  constructor({ dialogs, goesAlong = () => [], comesBack = () => ({}), onSent = () => {} }) {
    this.dialogs = dialogs;
    this.goesAlong = goesAlong;
    this.comesBack = comesBack;
    this.onSent = onSent;
    this.pending = [];
    this.decided = new Map();
    this.bearer = "";
  }

  /** An answer about a visit counts for one message only. */
  forget() {
    this.pending = [];
    this.decided.clear();
  }

  /**
   * Stand at the door of one engine. The runtime asks only before it contacts another origin,
   * and by the partner's name. Two desks on one host, such as GitHub Pages, would be visited
   * without a word. So the question is asked here, where the exact address is known.
   */
  guard(engine) {
    const { _makeCtx: makeContext, _compile: compile } = engine;
    engine._compile = async (...args) => {
      const compiled = await compile.apply(engine, args);
      if (!args[3]?.isTop && !staysHome(compiled.network)) throw new Error("Its agent wants to bring in other sites.");
      return compiled;
    };
    engine._makeCtx = (parts) => {
      const context = makeContext.call(engine, parts);
      const { resolveRemote } = context;
      context.requestConsent = async ({ kind }) => (kind === "network" ? "allow" : "decline");
      context.resolveRemote = async (ref, chain, span) => {
        const label = parts.network.linkLabels?.[ref] || ref;
        const visit = { ref, peerLabel: label, peerOrigin: ref.replace(/^https?:\/\//, "").replace(/\/[^/]*$/, ""), requestText: argsToText(engine.trace.spans.get(span)?.args) };
        visit.along = this.goesAlong(visit);
        this.pending.push(visit);
        if (await engine.askVisitor(() => this.decide(visit), parts.composition) !== "allow") {
          engine.trace.note("consent", { parent: span, origin: context.displayOrigin, peerOrigin: visit.peerOrigin, decision: "declined" });
          const no = `The visitor declined to contact ${label}. Continue without it.`;
          throw Object.assign(new Error(no), { toolResult: no });
        }
        try {
          const until = Date.now() + PATIENCE_MS;
          const left = () => until - Date.now();
          const knock = () => inTime(resolveRemote(ref, chain, span), left, "Nobody answers there.");
          // A visit needs some fifty small files. When the host has lost one of them, the second knock helps.
          const session = await knock().catch((error) => { if (left() < 2000) throw error; return knock(); });
          const holdClock = (ask) => engine.askVisitor(ask, parts.composition);
          return Object.create(session, { invoke: { value: (request, options) => this.visit(visit, session, request, options, holdClock) } });
        } catch (error) {
          throw Object.assign(new Error(`${label} could not be asked. ${error.message}`), { code: error.code });
        }
      };
      return context;
    };
  }

  /** Make one visit, as the visitor has seen it. `holdClock` stops the clock of the message while something is asked. */
  async visit(visit, session, request, options, holdClock) {
    if (request.user_message.text !== visit.requestText) throw new Error("These are not the words that the visitor has read. Nothing was sent.");
    const { deadline } = options.composition ?? {};
    // Somebody who hands something in may need minutes in the other site's window.
    const left = () => (visit.along.length || this.asking || !Number.isFinite(deadline) ? 1000 : options.composition.deadline - Date.now());
    if (visit.along.length) { this.bearer = new URL("./", visit.ref).href; this.holdClock = holdClock; }
    this.onSent(visit);
    try {
      const { result, slyData } = await inTime(session.invoke({ ...request, sly_data: pick(request.sly_data, visit.along) }, options), left, `${visit.peerLabel} did not answer in time.`);
      return { result, slyData: this.comesBack(visit, slyData ?? {}) };
    } finally {
      if (visit.along.length) this.bearer = "";
    }
  }

  /**
   * Ask the visitor about one visit. Visits the agents want at the same moment go on one
   * sheet, each with its exact words.
   */
  async decide(visit) {
    const name = ({ ref, requestText }) => `${ref}\n${requestText}`;
    if (!this.decided.has(name(visit))) {
      await new Promise((resolve) => { setTimeout(resolve, GATHER_MS); });
      const asked = new Map([visit, ...this.pending].filter((one) => !this.decided.has(name(one))).map((one) => [name(one), one]));
      this.asking = true;
      const allowed = await this.dialogs.askVisits([...asked.values()]).finally(() => { this.asking = false; });
      for (const [key, one] of asked) this.decided.set(key, allowed.includes(one) ? "allow" : "decline");
      this.pending = [];
    }
    return this.decided.get(name(visit));
  }

  /**
   * Another site may open its own window only while the visitor hands something in there.
   * A window that this page has opened can also change this page's address, so nobody gets
   * one for nothing. A message has 90 seconds. The time that the visitor spends in that window
   * is not part of them, or a ring would arrive there and be reported as lost here.
   */
  openWindow(request) {
    if (!this.bearer || !request.url.startsWith(this.bearer)) throw new Error("This site may not open a window now.");
    return new Promise((resolve, reject) => {
      this.holdClock(async () => {
        const popup = await this.dialogs.openWindow(request);
        resolve(popup);
        await untilClosed(popup);
      }).catch(reject);
    });
  }
}
