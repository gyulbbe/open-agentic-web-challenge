// What the page does about the slips of small models, and about one habit of large ones. Each
// of them used to end a visitor's step. None of this changes what a model decides.

const scalar = (value) => ["number", "boolean"].includes(typeof value);

function parsed(text) {
  try { return JSON.parse(text); } catch { return text; }
}

/** What a small model writes into a field that it has nothing for: "none", "", or a rent of 0. */
const isFiller = ({ type, enum: words, minimum }, value) => (["number", "integer"].includes(type) ? value === 0 && minimum > 0 : type === "string" && !words && /^[^\p{L}\p{N}]*(?:none|null|unknown|n\/a|not (?:stated|given|specified))?[^\p{L}\p{N}]*$/iu.test(value));

/** A fact with the words that say it. Where a tool asks for every fact, an empty one says that nobody has stated it. */
const isFact = (schema) => schema?.required?.join() === "words,value";

/**
 * Facts that a reader has left out of a form that it has mostly filled in, as empty ones. The
 * runtime names only the first one that is missing, so a small model sent a whole form again
 * for each of them, and three other notes on the pile stayed unread. A form with next to
 * nothing in it is no reading at all, and has to come again.
 */
function leftOut(schema, given) {
  const facts = (schema.required ?? []).filter((name) => isFact(schema.properties?.[name]));
  const open = facts.filter((name) => !Object.hasOwn(given, name));
  return open.length < facts.length / 2 ? Object.fromEntries(open.map((name) => [name, { words: "", value: "" }])) : {};
}

/**
 * Fit a value to a tool's schema. Small models write 1 where a tool asks for "1", or fill in
 * a field that the tool does not have or that nobody asked for, and the runtime is right to
 * refuse such a call as a whole. This changes how a value is written, never what it says.
 * Whatever still does not fit is left for the runtime to refuse.
 */
export function fit(schema, value) {
  if (["object", "array"].includes(schema.type) && typeof value === "string") value = parsed(value);
  switch (schema.type) {
    case "object": {
      // "Hill" alone is both the words and the value. A number or a yes needs its words, and the runtime asks for them.
      if (typeof value === "string" && isFact(schema) && /\p{L}{4}/u.test(value)) return { words: value, value };
      if (!value || typeof value !== "object" || Array.isArray(value)) return value;
      const needs = (name) => schema.required?.includes(name);
      const known = Object.entries(schema.properties || {}).filter(([name]) => Object.hasOwn(value, name) && (value[name] !== null || needs(name)));
      const fitted = Object.fromEntries(known.map(([name, part]) => [name, fit(part, value[name])]).filter(([name, given]) => needs(name) || !isFiller(schema.properties[name], given)));
      return { ...fitted, ...leftOut(schema, fitted) };
    }
    case "array": return Array.isArray(value) ? value.map((one) => fit(schema.items, one)) : typeof value === "string" ? [value] : value;
    case "string": return value === null ? "" : scalar(value) ? String(value) : typeof value?.value === "string" ? value.value : value;
    case "number": case "integer": return typeof value === "string" && value.trim() && Number.isFinite(Number(value)) ? Number(value) : value;
    case "boolean": return /^(?:true|yes)$/i.test(value) ? true : /^(?:false|no)$/i.test(value) ? false : value;
    default: return value;
  }
}

/** Fit every tool call in a model's answer to the tools it was offered. */
function fitCalls(toolCalls = [], tools = []) {
  for (const { function: call } of toolCalls) {
    const schema = tools.find((one) => one.function?.name === call.name)?.function.parameters;
    const given = schema && parsed(call.arguments);
    if (given && typeof given === "object") call.arguments = JSON.stringify(fit(schema, given));
  }
}

/**
 * The calls of one step that can run side by side. Large models like to plan ahead: they ask a
 * partner site and use its answer in one breath. But what a partner brings reaches the page's
 * own tools only when all calls of a step have ended, and one helper builds on what the one
 * before it left on the table. So whatever depends on an earlier call waits, and the model
 * makes that call in its next step.
 */
export function sideBySide(toolCalls, helpers) {
  const kind = ({ function: { name } }) => (name.startsWith("website_") ? "tool" : helpers.has(name) ? "helper" : "partner");
  const first = toolCalls.findIndex((one) => kind(one) !== "tool");
  if (first < 0) return toolCalls;
  return toolCalls.filter((one, at) => at <= first || (kind(toolCalls[first]) === "partner" && kind(one) === "partner"));
}

/** What came back from the calls of the last step. */
const lastStep = (messages) => messages.slice(messages.findLastIndex((one) => one.role !== "tool") + 1);

/** A call that never ran, because the visitor has taken its sheet away without a yes. */
const isTurnedDown = ({ name = "", content }) => (name.startsWith("website_") ? parsed(content)?.status === "cancelled" : /^The visitor declined to contact /.test(content));

/** What a turn ends with when the page knows the words, so nobody asks the model. */
const done = (content) => ({ content, toolCalls: [], finishReason: "stop", usage: null, model: "" });

/** The words that end an agent's turn as they stand, or "" when the model has to go on (see `forgive`). */
async function asItStands(messages, helpers, page) {
  const { final, stands, say } = resultOf(messages.at(-1));
  if (final) return say;
  const results = lastStep(messages);
  if (results.length && results.every(isTurnedDown)) return (await page.afterNo?.()) ?? "";
  // Out of two results of one step somebody has to make one answer.
  if (results.length !== 1) return "";
  const [{ name, content }] = results;
  if (stands) return say;
  return page.speaksForItself && helpers.has(name) && !content.startsWith("Error from tool") ? wordsOf(content) : "";
}

/** What a helper on this page has said. The runtime wraps it, with a note on who said it. */
const wordsOf = (content) => { const said = parsed(content); return typeof said?.text === "string" ? said.text : content; };

/** The names of the agents in a network. Its list also holds the page's own actions, and those give no instructions to anybody. */
export const agentsIn = (network) => new Set(network.config.tools.filter((one) => one.instructions).map((one) => one.name));

/** A question starts nothing. Where the page knows what looks up the answer, a call to a helper becomes that one. */
function askedOnly(toolCalls, helpers, page) {
  const [first] = toolCalls;
  const named = helpers.has(first?.function.name) ? page.lookUp : null;
  return named ? [{ ...first, function: { name: `website_${named.tool}`, arguments: JSON.stringify(named.args) } }] : toolCalls;
}

const LONGEST_LOOP = 300;

/** Where a text has said something once and then only says it again and again, or -1. */
export function loopAt(text) {
  for (let size = 12; size <= LONGEST_LOOP && size * 4 <= text.length; size += 1) {
    const end = text.slice(-size);
    if (end.trim() && [2, 3, 4].every((times) => text.slice(-size * times, -size * (times - 1) || undefined) === end)) {
      // Some servers send an answer in one piece, so go back to the first round.
      let start = text.length - size * 4;
      while (start > 0 && text[start - 1] === text[start - 1 + size]) start -= 1;
      return start + size;
    }
  }
  return -1;
}

/**
 * Ask a model, and stop listening when it has said the same thing four times in a row. Small
 * models get stuck like that now and then, and would go on for minutes.
 */
async function listen(chat, call) {
  const stop = new AbortController();
  const pass = () => stop.abort(call.signal.reason);
  if (call.signal?.aborted) pass(); else call.signal?.addEventListener("abort", pass, { once: true });
  let text = "";
  let loop = -1;
  const onContentDelta = (more) => {
    text += more;
    if (loop < 0) loop = loopAt(text);
    if (loop < 0) call.onContentDelta?.(more); else stop.abort();
  };
  try {
    const answer = await chat({ ...call, onContentDelta, signal: stop.signal });
    if (loop < 0) return answer;
  } catch (error) {
    if (loop < 0) throw error;
  } finally {
    call.signal?.removeEventListener("abort", pass);
  }
  return done(text.slice(0, loop).trim());
}

/** What one of the page's own actions answered. Another site's answer never counts, because the runtime wraps it as plain text. */
const resultOf = (message) => (message?.role === "tool" && parsed(message.content)?.result) || {};

/** A result as a model gets to see it. What the page would say `otherwise` is no hint for it. */
function withoutHint(message) {
  if (!resultOf(message).otherwise) return message;
  const { result: { otherwise, ...result }, ...rest } = parsed(message.content);
  return { ...message, content: JSON.stringify({ ...rest, result }) };
}

/** A call to one of the page's own actions that did not fit it, so it never ran. */
const refused = ({ role, name = "", content }) => role === "tool" && name.startsWith("website_") && String(content).startsWith("Error from tool");

/** How often the page may refuse one and the same call before an agent has to stop. */
const ENOUGH = 2;

/** Every call in these messages that was refused, as often as it was. */
function refusals(messages) {
  let open = new Map();
  return messages.flatMap((one) => {
    if (one.tool_calls?.length) open = new Map(one.tool_calls.map((call) => [call.id, call.function]));
    return refused(one) && open.has(one.tool_call_id) ? [open.get(one.tool_call_id)] : [];
  });
}

/** True when a model wants nothing but what has been refused more than once. It would go on until its steps are used up. */
const isStuck = (toolCalls, before) => toolCalls.length > 0 && toolCalls.every(({ function: { name, arguments: args } }) => before.filter((one) => one.name === name && one.arguments === args).length >= ENOUGH);

/**
 * "Invalid arguments.about." does not say what would have been right, and "Missing
 * arguments.home_beds." names one field of twenty. The tool's schema knows them all.
 */
function explain(message, tools = []) {
  if (!refused(message)) return message;
  const { properties = {}, required = [] } = tools.find((one) => one.function?.name === message.name)?.function.parameters ?? {};
  const [, what, field] = /\b(Missing|Invalid) arguments\.(\w+)/.exec(message.content) ?? [];
  const words = properties[field]?.enum;
  if (words) return { ...message, content: `${message.content} It can only be one of these: ${words.join(", ")}. If none of them fits, call another tool.` };
  if (what === "Missing" && required.filter((name) => isFact(properties[name])).length > 1) return { ...message, content: `${message.content} Send the whole form in one call, with all of these: ${required.join(", ")}. Each fact has words and value, and both stay empty for what is not stated.` };
  return message;
}

/** What an agent still has to do before it may answer, in `now`, and what the page can say without it, in `otherwise`. A refused call changes nothing about that. */
const openJob = (messages) => resultOf(messages.findLast((one) => one.role !== "assistant" && !refused(one)));

/**
 * What an agent gets to see. A result marked "fresh" starts a job that has nothing to do with
 * the ones before it, such as the next note on a pile. The agent then sees its instructions,
 * its first call, that result and what came after it. So a note in Ukrainian does not colour
 * the next one in Spanish, and a note that gives orders cannot touch any other.
 */
function freshEyes(messages) {
  const start = messages.findLastIndex((one) => resultOf(one).fresh);
  if (start < 0) return messages;
  const asked = messages.slice(0, start).findLastIndex((one) => one.role === "user");
  const first = messages.findIndex((one, at) => at > asked && one.tool_calls?.length);
  const [call] = messages[first].tool_calls;
  const after = messages.slice(start + 1);
  // Results of calls made in the same breath have lost the message they belong to.
  while (after[0]?.role === "tool") after.shift();
  return [...messages.slice(0, first), { ...messages[first], tool_calls: [call] }, { ...messages[start], tool_call_id: call.id, name: call.function.name }, ...after];
}

/** True when nothing shows that a model has answered. A web page at the address looks like that to the runtime. */
const isNobody = ({ content, toolCalls, finishReason, usage, model }) => !content && !toolCalls?.length && !finishReason && !usage && !model;

/**
 * Help all agents that share a runtime's model client:
 * - values of the wrong type in a tool call are put right;
 * - a call that needs the answer of another one in the same step waits for the next step;
 * - an answer that goes round in circles ends after the first round;
 * - a line break that a model copies out of a tool's JSON, as \n, becomes one again;
 * - an address that answers without any model behind it is an error, and no empty answer;
 * - an agent that answers while its last result still names a job, in "now", is reminded once,
 *   also after a call that did not fit. When a small one still only talks, the page says what it
 *   can say without that job, in "otherwise";
 * - a refused call comes back with the values that would have fitted, and an agent that makes
 *   the same one again and again is stopped, so that the page can speak instead;
 * - a job marked "fresh" is seen without the ones before it;
 * - a result marked "final" is the agent's answer as it stands, so nobody is asked to say it again,
 *   and so is one that "stands", when it is the only one of its step.
 *
 * `helpers` are the names of the agents on this page. Where a `page` "speaksForItself", what a
 * helper brings is the answer as it stands, too. No helper starts to work when the page names a
 * call that looks up the answer, in "lookUp". And "afterNo" is what it says when the visitor
 * has turned down every sheet of a step.
 */
export function forgive(llm, helpers = new Set(), page = {}) {
  const chat = llm.chat.bind(llm);
  const ask = async (call) => {
    const answer = await listen(chat, call);
    if (isNobody(answer)) throw new Error("This address does not answer like a provider of models. Open AI model settings and check it.");
    return answer;
  };
  llm.chat = async (request) => {
    const words = await asItStands(request.messages, helpers, page);
    if (words) return done(words);
    const { now: job, otherwise } = openJob(request.messages);
    const call = { ...request, messages: freshEyes(request.messages).map((one) => explain(withoutHint(one), request.tools)) };
    let answer = await ask(call);
    if (job && !answer.toolCalls?.length) {
      answer = await ask({ ...call, messages: [...call.messages, { role: "user", content: `You are not done yet. ${job}` }] });
      // What a small model says instead of doing it is mostly made up.
      if (!answer.toolCalls?.length && otherwise && page.speaksForItself) return done(otherwise);
    }
    fitCalls(answer.toolCalls, call.tools);
    if (isStuck(answer.toolCalls ?? [], refusals(request.messages))) return done("");
    return { ...answer, content: (answer.content ?? "").replaceAll("\\n", "\n"), toolCalls: sideBySide(askedOnly(answer.toolCalls ?? [], helpers, page), helpers) };
  };
}
