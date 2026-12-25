// The demo voice: a script that answers where a language model would, so anybody can try the
// site without a key. It is not AI, and the page always says so.
//
// The runtime does not know the difference. It sends the network's real instructions and
// tools to the address in agent-manifest.json, and this file answers that address inside
// the page, in the same streaming format as a provider. The agents, the tools, the
// questions to the visitor and the calls to other sites all run for real. Only the choice
// of words and tools is scripted.

import { splitNote } from "./page-note.js";

const PATH = "/demo-voice/v1/chat/completions";
const encoder = new TextEncoder();

export class DemoVoice {
  /**
   * @param {{knows:(instructions:string)=>boolean, answer:(call:object)=>object}[]} roles
   *   one script per agent; `answer` returns {text} or {calls:[[tool, arguments], ...]}, and
   *   with `pause` how many words' time it takes to read something first
   */
  constructor(roles, { pace = 14 } = {}) {
    this.roles = roles;
    this.pace = pace;
  }

  /** Answer the demo address from inside this page. Every other request passes through. */
  install() {
    const real = globalThis.fetch.bind(globalThis);
    globalThis.fetch = (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input, globalThis.location?.href);
      return url.pathname.endsWith(PATH) ? this.respond(JSON.parse(init.body), init.signal) : real(input, init);
    };
  }

  /** Make the reply one agent would give to these messages. */
  static reply(roles, body) {
    const messages = body.messages || [];
    const instructions = messages.filter((one) => one.role === "system").map((one) => one.content).join("\n");
    const tools = (body.tools || []).map((tool) => tool.function.name);
    const lastUser = messages.map((one) => one.role).lastIndexOf("user");
    const results = [];
    const names = new Map();
    for (const message of messages.slice(lastUser + 1)) {
      for (const call of message.tool_calls || []) names.set(call.id, call.function);
      if (message.role === "tool") results.push(DemoVoice.readResult(names.get(message.tool_call_id), message.content));
    }
    const role = roles.find((one) => one.knows(instructions));
    const { text: request, note } = splitNote(messages[lastUser]?.content);
    const earlier = messages.slice(0, Math.max(0, lastUser)).filter((one) => one.role !== "system");
    if (!role) return { text: "The demo voice has no script for this agent." };
    return role.answer({ request, note, tools, results, earlier, instructions });
  }

  /** A tool's answer as {tool, args, ok, data, text}. Site actions wrap their result in a receipt. */
  static readResult(call, content) {
    const text = String(content ?? "");
    let data = null;
    let args = {};
    try { args = JSON.parse(call?.arguments || "{}"); } catch { /* Keep the empty arguments. */ }
    try { data = JSON.parse(text); } catch { /* A plain text answer. */ }
    const result = data && typeof data === "object" && "status" in data && "result" in data ? data.result : data;
    return { tool: call?.name || "", args, status: data?.status || "", data: result, text };
  }

  async respond(body, signal) {
    const { text = "", calls = [], pause = 0 } = DemoVoice.reply(this.roles, body);
    const id = `demo-${crypto.randomUUID()}`;
    const chunk = (delta, finish = null) => encoder.encode(`data: ${JSON.stringify({ id, object: "chat.completion.chunk", model: "demo-voice", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    const { pace } = this;
    const stopped = new Promise((resolve) => { signal?.addEventListener("abort", resolve, { once: true }); });
    const wait = (ms) => Promise.race([stopped, new Promise((resolve) => { setTimeout(resolve, ms); })]);
    const stream = new ReadableStream({
      async start(controller) {
        await wait(pace * (16 + pause));
        for (const piece of text.match(/\s*\S+/g) || []) {
          if (signal?.aborted) break;
          controller.enqueue(chunk({ content: piece }));
          await wait(pace);
        }
        calls.forEach(([name, args], index) => controller.enqueue(chunk({ tool_calls: [{ index, id: `${id}-${index}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] })));
        controller.enqueue(chunk({}, calls.length ? "tool_calls" : "stop"));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });
    return new Response(stream, { status: 200, headers: { "content-type": "text/event-stream" } });
  }
}
