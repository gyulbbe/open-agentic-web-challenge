// Three slips that a small model makes in its tool calls, and what the page does about them.
// Each one used to end a visitor's step. None of this changes what a model decides.

const scalar = (value) => ["number", "boolean"].includes(typeof value);

function parsed(text) {
  try { return JSON.parse(text); } catch { return text; }
}

/**
 * Fit a value to a tool's schema. Small models write 1 where a tool asks for "1", or fill in
 * a field that the tool does not have, and the runtime is right to refuse such a call as a
 * whole. This changes how a value is written, never what it says. Whatever still does not
 * fit is left for the runtime to refuse.
 */
export function fit(schema, value) {
  if (["object", "array"].includes(schema.type) && typeof value === "string") value = parsed(value);
  switch (schema.type) {
    case "object": {
      if (!value || typeof value !== "object" || Array.isArray(value)) return value;
      const known = Object.entries(schema.properties || {}).filter(([name]) => Object.hasOwn(value, name) && (value[name] !== null || schema.required?.includes(name)));
      return Object.fromEntries(known.map(([name, part]) => [name, fit(part, value[name])]));
    }
    case "array": return Array.isArray(value) ? value.map((one) => fit(schema.items, one)) : typeof value === "string" ? [value] : value;
    case "string": return value === null ? "" : scalar(value) ? String(value) : value;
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
 * The job an agent has not finished, by the last result it read. The page's own actions name
 * it in "now". Another site's answer cannot, because the runtime wraps it as plain text.
 */
function unfinished(messages) {
  const last = messages.at(-1);
  return (last?.role === "tool" && parsed(last.content)?.result?.now) || "";
}

/**
 * Help all agents that share a runtime's model client:
 * - values of the wrong type in a tool call are put right;
 * - after a server error the page asks once more, because a tool call with a bracket too
 *   many makes a local model's own server fail;
 * - an agent that answers while its last result still names a job is reminded once.
 */
export function forgive(llm) {
  const { chat } = llm;
  const ask = (call) => chat.call(llm, call).catch((error) => {
    if (!(error.status >= 500) || call.signal?.aborted) throw error;
    return chat.call(llm, call);
  });
  llm.chat = async (call) => {
    let answer = await ask(call);
    const job = answer.toolCalls?.length ? "" : unfinished(call.messages);
    if (job) answer = await ask({ ...call, messages: [...call.messages, { role: "user", content: `You are not done yet. ${job}` }] });
    fitCalls(answer.toolCalls, call.tools);
    return answer;
  };
}
