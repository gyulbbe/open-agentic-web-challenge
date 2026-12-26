// Where the five sites live. One map per place, and the build writes the right addresses
// into every network, manifest and page.

const DESKS = ["harbour-row", "millrace", "saint-brigids", "canal-quarter"];
const GITHUB = "https://gyulbbe.github.io/open-agentic-web-challenge";
const { SITE_AT = GITHUB, DESKS_AT = `${GITHUB}/desks/{desk}` } = process.env;
/** The first of five ports in a row. PORT=5000 npm run dev takes 5000 to 5004. */
const PORT = Number(process.env.PORT) || 4100;
/** One address for each desk, from a pattern such as "https://{desk}.example.org". */
const each = (pattern) => Object.fromEntries(DESKS.map((name) => [name, pattern.replace("{desk}", name)]));

export const TARGETS = {
  // Five ports are five origins, as strict as five real domains.
  local: { site: `http://localhost:${PORT}`, desks: Object.fromEntries(DESKS.map((name, i) => [name, `http://localhost:${PORT + 1 + i}`])) },
  // One account on GitHub Pages is one origin, so the desks live in folders of their own.
  github: { site: GITHUB, desks: each(`${GITHUB}/desks/{desk}`) },
  // Any other hosts: SITE_AT="https://example.org" DESKS_AT="https://{desk}.example.org" node scripts/build.mjs own
  own: { site: SITE_AT, desks: each(DESKS_AT) },
};

export { DESKS };

/** The folder of one site inside a target's output. */
export function folderOf(target, name) {
  const shared = new URL(TARGETS[target].site).origin === new URL(TARGETS[target].desks[DESKS[0]]).origin;
  if (name === "site") return shared ? "." : "site";
  return shared ? `desks/${name}` : name;
}
