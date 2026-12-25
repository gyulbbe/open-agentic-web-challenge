// Turns an agent's short Markdown into page elements. It builds text nodes, never HTML, so
// an answer cannot bring its own code or styles into the page.

import { h } from "../dom.js";

const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\((?:https?:\/\/[^\s)]+|[\w-]+\.html)\)|https?:\/\/[^\s)<>"]+[^\s)<>".,;:!?]|\b[A-Z]{1,4}-\d{1,5}\b|\b[2-9A-Z]{4}-[2-9A-Z]{4}\b)/g;

const ours = ({ origin }) => origin === location.origin;

/** The address as a link, or null for one that the page does not know. */
function known(address, knows) {
  try {
    const url = new URL(address, document.baseURI);
    return ours(url) || knows(url) ? url.href : null;
  } catch { return null; }
}

/**
 * Render one line: bold, code, links, and home numbers that stay in one piece.
 *
 * @param {(url:URL)=>boolean} knows which addresses on other sites may become a link. Any
 *   other could come from a stranger's note or another site's agent, and stays plain text.
 */
export function inline(text, knows = () => false) {
  return text.split(INLINE).filter(Boolean).map((part) => {
    if (/^[2-9A-Z]{1,4}-[0-9A-Z]{1,5}$/.test(part)) return h("span", { class: "whitespace-nowrap" }, part);
    if (/^\*\*.+\*\*$/.test(part)) return h("strong", {}, part.slice(2, -2));
    if (/^`.+`$/.test(part)) return h("code", { class: "font-mono text-[0.92em]" }, part.slice(1, -1));
    const [, label = part, address = part] = /^\[([^\]]+)\]\(([^\s)]+)\)$/.exec(part) ?? [];
    if (label === part && !/^https?:\/\//.test(part)) return part.replace(/(^|\s)[*_](\S[^*_]*)[*_](?=\s|[.,!?]|$)/g, "$1$2");
    const href = known(address, knows);
    return href ? h("a", { class: "link break-words", href, target: "_blank", rel: "noopener noreferrer" }, label) : label === part ? part : `${label} (${address})`;
  });
}

const cells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

/** Render short Markdown: paragraphs, lists, headings, tables, bold, code and links (see inline). */
export function words(text, knows) {
  const line = (one) => inline(one, knows);
  const blocks = String(text || "").trim().split(/\n{2,}/);
  return blocks.flatMap((block) => {
    const lines = block.split("\n").filter((line) => line.trim());
    if (!lines.length) return [];
    if (lines.length > 2 && lines[0].includes("|") && /^[\s|:-]+$/.test(lines[1])) {
      return h("div", { class: "overflow-x-auto" }, h("table", { class: "w-full text-left text-sm" },
        h("thead", {}, h("tr", {}, cells(lines[0]).map((cell) => h("th", { class: "border-b-2 border-ink py-1 pr-3" }, line(cell))))),
        h("tbody", {}, lines.slice(2).map((row) => h("tr", {}, cells(row).map((cell) => h("td", { class: "border-b border-line py-1 pr-3 align-top" }, line(cell))))))));
    }
    const out = [];
    for (const one of lines) {
      const item = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(one);
      const numbered = /^\s*\d+[.)]/.test(one);
      if (item) {
        const tag = numbered ? "ol" : "ul";
        if (out.at(-1)?.localName !== tag) out.push(h(tag, { class: `pl-5 space-y-1 ${numbered ? "list-decimal" : "list-disc"}` }));
        out.at(-1).append(h("li", {}, line(item[1])));
      } else if (/^#{1,6}\s/.test(one)) out.push(h("p", { class: "font-bold" }, line(one.replace(/^#+\s*/, ""))));
      else if (out.at(-1)?.localName === "p" && !out.at(-1).classList.contains("font-bold")) out.at(-1).append(h("br"), ...line(one));
      else out.push(h("p", {}, line(one)));
    }
    return out;
  });
}
