// Small models write 1 where a tool asks for "1", or fill in a field that the tool does not
// have. The runtime is right to be strict and refuses such a call as a whole. This puts the
// slip right before the call runs. It changes how a value is written, never what it says,
// and whatever still does not fit is left for the runtime to refuse.

const scalar = (value) => ["number", "boolean"].includes(typeof value);

function parsed(text) {
  try { return JSON.parse(text); } catch { return text; }
}

/** Fit one value to its part of a tool's schema. */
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
export function fitCalls(toolCalls = [], tools = []) {
  for (const { function: call } of toolCalls) {
    const schema = tools.find((one) => one.function?.name === call.name)?.function.parameters;
    const given = schema && parsed(call.arguments);
    if (given && typeof given === "object") call.arguments = JSON.stringify(fit(schema, given));
  }
}
