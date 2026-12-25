// The files the agentic-web runtime reads next to a network: its JSON form, the discovery
// files and the bridge page. They are the same files that build_network.mjs of the
// agentify-website skill writes; the build runs that script with --check to prove it. This
// version also runs in a browser, where the "Make a desk" page needs it.

/**
 * Fill in <<name>> marks. A mark nobody filled is a mistake, so it throws. What stands between
 * <<if name>> and <<end>> stays only when that name has a value, and after <<if not name>> only
 * when it has none.
 */
export function fillText(text, words, { html = false } = {}) {
  const kept = text.replace(/<<if (not )?(\w+)>>(.*?)<<end>>/gs, (_, not, name, part) => (Boolean(words[name]) === !not ? part : ""));
  return kept.replace(/<<(\w+)>>/g, (_, name) => {
    const value = words[name];
    if (value === undefined || value === null) throw new Error(`Nothing to put in for <<${name}>>.`);
    return html ? String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;") : String(value).replace(/["\\]/g, "'");
  });
}

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * @param {{name:string, hocon:string, manifest:object, bridgePage:string, bridgeModule:boolean, runtime:object}} parts
 * @returns {Map<string,string>} path to text
 */
export function networkFiles({ name, hocon, manifest, bridgePage, bridgeModule, runtime }) {
  const config = runtime.parseHocon(hocon);
  // Agents list website_<action> tools. The runtime finds each one through a toolbox agent.
  const resolved = new runtime.AgentNetwork(structuredClone(config), name).config;
  const known = new Set(resolved.tools.map((agent) => agent.name));
  for (const agent of resolved.tools) {
    for (const tool of agent.tools || []) {
      if (typeof tool !== "string" || !tool.startsWith("website_") || known.has(tool)) continue;
      known.add(tool);
      config.tools.push({ name: tool, toolbox: tool });
    }
  }
  const { errors } = runtime.validateNetwork(new runtime.AgentNetwork(structuredClone(config), name));
  if (errors.length) throw new Error(errors.join(" "));
  const full = structuredClone(manifest);
  full.networks[0].sample_queries = config.metadata.sample_queries;
  const protocol = full.agent_mcp.protocol.replace(/-agent-mcp\/v1$/, "");
  const files = new Map();
  files.set(`${name}.hocon`, hocon);
  files.set(`${name}.network.json`, json(config));
  files.set("agent-manifest.json", json(full));
  files.set("agent-mcp.json", json(full.agent_mcp));
  files.set("links.json", json({ networks: {} }));
  files.set(`.well-known/${protocol}.json`, json(full.linking));
  files.set(`.well-known/${protocol}-agent.json`, json(full.agent_mcp));
  files.set("bridge/action-bridge.html", bridgePage);
  files.set("bridge/agent-manifest.json", json({ networks: [{ name }], actions: { version: 1, ...(bridgeModule ? { module: "./bridge-actions.js" } : {}) } }));
  return files;
}
