// Stands in for a large model when no key is at hand. It follows the demo voice's scripts,
// but it answers over HTTP like a provider, and it has the habits of large models:
//
//   - it says a few words before it uses a tool, and thinks aloud before that
//   - it plans ahead, and calls tools in one step that depend on each other
//   - the arguments of a call arrive in many small pieces
//   - it can take its time before each answer
//
// It also refuses what a strict provider refuses: a tool call without its result, or a
// result without its call. It shows how the page copes, and says nothing about a model.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const BUILT = new URL("../dist/local/site/", import.meta.url);
const HEADERS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-private-network": "true" };
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** What a provider would complain about in these messages, or "". */
function complaint(messages) {
  let open = new Set();
  for (const { role, tool_calls: calls = [], tool_call_id: id } of messages) {
    if (role === "tool") { if (!open.delete(id)) return "a tool result without its call"; continue; }
    if (open.size) return "a tool call without its result";
    open = new Set(calls.map((one) => one.id));
  }
  return open.size ? "a tool call without its result" : "";
}

/** What a model that plans ahead calls in the same breath, although it needs the answer of the first call. */
function ahead(name, tools) {
  // The front agent sends two helpers at once.
  if (name === "door_knocker") return [["card_reader", { request: "Read the notes." }]];
  if (name.startsWith("website_") || tools.includes("card_reader")) return [];
  // A helper asks a partner site, and wants to use what that site has not said yet.
  return ["website_find_rings", "website_use_answer"].filter((own) => tools.includes(own)).map((own) => [own, {}]);
}

/**
 * Start it on a free port.
 *
 * @param {{think?:number, site?:string}} options how many seconds it thinks before each answer, and the
 *   address of the site under test, because the names of the agents' tools depend on it
 * @returns {Promise<{router:string, model:string, close:Function}>}
 */
export async function standIn({ think = 0, site = "" } = {}) {
  const { demoRoles } = await import(new URL("js/demo-roles.js", BUILT));
  const { DemoVoice } = await import(new URL("lib/assistant/demo-voice.js", BUILT));
  const desks = site ? await (await fetch(new URL("data/desks.json", site))).json() : JSON.parse(await readFile(new URL("data/desks.json", BUILT), "utf8"));
  const { notes } = JSON.parse(await readFile(new URL("data/readings.json", BUILT), "utf8"));
  const roles = demoRoles(notes, { desks, areas: Object.assign({}, ...Object.values(desks).map((desk) => desk.areas)) });

  const server = createServer(async (request, response) => {
    if (request.method !== "POST") { response.writeHead(request.method === "OPTIONS" ? 204 : 404, HEADERS).end(); return; }
    let body = "";
    for await (const part of request) body += part;
    const { messages, tools = [] } = JSON.parse(body);
    const wrong = complaint(messages);
    if (wrong) { response.writeHead(400, { ...HEADERS, "content-type": "application/json" }).end(JSON.stringify({ error: { message: `The stand-in found ${wrong}.` } })); return; }

    // Without tools the page wants a translation. This stand-in knows no languages, and says the same again.
    const { text = "", calls = [] } = tools.length ? DemoVoice.reply(roles, { messages, tools }) : { text: messages.at(-1).content };
    const all = calls.length ? [...calls, ...ahead(calls[0][0], tools.map((one) => one.function.name))] : [];
    const id = crypto.randomUUID();
    const chunk = (delta, finish = null) => response.write(`data: ${JSON.stringify({ id, object: "chat.completion.chunk", model: "stand-in", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    response.writeHead(200, { ...HEADERS, "content-type": "text/event-stream" });
    chunk({ role: "assistant", content: "", reasoning: "What does the visitor need here?" });
    await wait(think * 1000);
    for (const piece of (all.length ? "Let me see to that." : text).match(/\s*\S+/g) || []) chunk({ content: piece });
    for (const [index, [name, args]] of all.entries()) {
      chunk({ tool_calls: [{ index, id: `call_${id}_${index}`, type: "function", function: { name, arguments: "" } }] });
      for (const piece of JSON.stringify(args).match(/[\s\S]{1,17}/g)) chunk({ tool_calls: [{ index, function: { arguments: piece } }] });
    }
    chunk({}, all.length ? "tool_calls" : "stop");
    response.end("data: [DONE]\n\n");
  });
  await new Promise((resolve) => { server.listen(0, "127.0.0.1", resolve); });
  return { router: `http://localhost:${server.address().port}/v1`, model: "stand-in", close: () => server.close() };
}
