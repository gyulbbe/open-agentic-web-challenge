// What the page does when the visitor's provider refuses a request. It waits when the provider
// says for how long, and names the paid model when a free one is too busy. It never turns to
// a model that costs money by itself.

import { OpenRouterConnect } from "../../runtime/openrouter-connect.js";

/** In milliseconds. A message has 90 seconds, and the agents need some of them. */
const LONGEST_PAUSE = 60_000;
/** Before the second and the third try, for a provider that is busy and does not say how long. */
const PAUSES = [2000, 5000];
/** What providers answer when they are busy. The last one is Anthropic's. */
const BUSY = [429, 503, 529];
const UNITS = { ms: 1, s: 1000, m: 60_000, h: 3_600_000 };
const FREE = ":free";

/** How long a provider wants us to wait, in milliseconds, or undefined: "Please try again in 1m2.5s." */
function asksFor(reply, now) {
  const [, span] = /(?:try again|retry) (?:in|after) ((?:[\d.]+\s?(?:ms|[smh])[a-z]*\s?)+)/i.exec(reply) ?? [];
  if (span) return [...span.matchAll(/([\d.]+)\s?(ms|[smh])/gi)].reduce((sum, [, number, unit]) => sum + number * UNITS[unit.toLowerCase()], 0);
  const [, reset] = /"X-RateLimit-Reset":\s*"?(\d{13})/i.exec(reply) ?? [];
  return reset && Math.max(reset - now, 0);
}

/** True for the address of a program on the visitor's own computer, such as Ollama. */
export const isThisComputer = (hostname) => ["localhost", "127.0.0.1", "[::1]"].includes(hostname);

/** How long to wait before the same request goes out once more, in milliseconds, or null when that would not help. */
export function pauseBefore({ status, body = "" }, tries, now = Date.now()) {
  // A tool call with a bracket too many makes a local model's own server fail.
  if (!BUSY.includes(status)) return status >= 500 && tries === 0 ? 0 : null;
  const asked = asksFor(body, now);
  if (asked !== undefined) return asked <= LONGEST_PAUSE && tries < 3 ? asked + 500 : null;
  // An empty purse stays empty, and a pool that everybody shares stays full.
  return /quota|billing|credit|shared_pool/i.test(body) ? null : PAUSES[tries] ?? null;
}

function until(moment, signal) {
  return new Promise((resolve, reject) => {
    const stop = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", stop); resolve(); }, moment - Date.now());
    if (signal?.aborted) stop(); else signal?.addEventListener("abort", stop, { once: true });
  });
}

/**
 * Lets model clients ask again when that can help. All agents share one pause, because each
 * request that is refused may count against the same limit.
 */
export class Patience {
  /**
   * @param {(refusal:Error, seconds:number)=>void} onPause hears of each pause, and with 0
   *   seconds of its end
   */
  constructor(onPause = () => {}) {
    this.onPause = onPause;
    this.rested = 0;
    this.refusal = null;
  }

  /** Teach it to one of the runtime's model clients. Every network has its own. */
  teach(llm) {
    const chat = llm.chat.bind(llm);
    llm.chat = async (call) => {
      for (let tries = 0; ; tries += 1) {
        await this.rest(call.signal);
        try { return await chat(call); } catch (error) {
          const pause = call.signal?.aborted ? null : pauseBefore(error, tries);
          if (pause === null) throw error;
          this.refusal = error;
          this.rested = Math.max(this.rested, Date.now() + pause);
        }
      }
    };
  }

  async rest(signal) {
    if (this.rested <= Date.now()) return;
    this.onPause(this.refusal, Math.ceil((this.rested - Date.now()) / 1000));
    await until(this.rested, signal);
    this.onPause(this.refusal, 0);
  }
}

/** The paid model behind a free one at OpenRouter, and why somebody may want it. Null for any other model. */
export function paidOne({ router = "", model = "" }) {
  if (router !== OpenRouterConnect.ROUTER || !model.endsWith(FREE)) return null;
  const name = model.slice(0, -FREE.length);
  // Maya's whole story: about 130,000 tokens in and 5,000 out, at the prices of December 2026.
  const price = model === OpenRouterConnect.MODEL ? "costs your account about 2 cents for a whole visit" : "is charged to your account";
  return { name, why: `Everybody at OpenRouter shares this free model, so it often refuses. The paid ${name} ${price}.` };
}
