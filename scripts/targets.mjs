// Where the five sites live. One map per place, and the build writes the right addresses
// into every network, manifest and page.

const DESKS = ["harbour-row", "millrace", "saint-brigids", "canal-quarter"];
const under = (base) => Object.fromEntries(DESKS.map((name) => [name, `${base}/desks/${name}`]));
const GITHUB = "https://gyulbbe.github.io/open-agentic-web-challenge";

export const TARGETS = {
  // Five ports are five origins, as strict as five real domains.
  local: { site: "http://localhost:4100", desks: Object.fromEntries(DESKS.map((name, i) => [name, `http://localhost:${4101 + i}`])) },
  // One account on GitHub Pages is one origin, so the desks live in folders of their own.
  github: { site: GITHUB, desks: under(GITHUB) },
};

export { DESKS };

/** The folder of one site inside a target's output. */
export function folderOf(target, name) {
  const shared = new URL(TARGETS[target].site).origin === new URL(TARGETS[target].desks[DESKS[0]]).origin;
  if (name === "site") return shared ? "." : "site";
  return shared ? `desks/${name}` : name;
}
