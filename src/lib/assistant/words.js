// Turns an agent's short Markdown into page elements. It builds text nodes, never HTML, so
// an answer cannot bring its own code or styles into the page.

import { h } from "../dom.js";

const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s)<>"]+[^\s)<>".,;:!?]|\b[A-Z]{1,4}-\d{1,5}\b|\b[2-9A-Z]{4}-[2-9A-Z]{4}\b)/g;

/** Render one line: bold, code, links, and home numbers that stay in one piece. */
export function inline(text) {
  return text.split(INLINE).filter(Boolean).map((part) => {
    if (/^[2-9A-Z]{1,4}-[0-9A-Z]{1,5}$/.test(part)) return h("span", { class: "whitespace-nowrap" }, part);
    if (/^\*\*.+\*\*$/.test(part)) return h("strong", {}, part.slice(2, -2));
    if (/^`.+`$/.test(part)) return h("code", { class: "font-mono text-[0.92em]" }, part.slice(1, -1));
    const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    const url = link?.[2] || (/^https?:\/\//.test(part) ? part : "");
    return url ? h("a", { class: "link break-words", href: url, target: "_blank", rel: "noopener noreferrer" }, link?.[1] || part) : part.replace(/(^|\s)[*_](\S[^*_]*)[*_](?=\s|[.,!?]|$)/g, "$1$2");
  });
}

const cells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

/** Render short Markdown: paragraphs, lists, headings, tables, bold, code and links. */
export function words(text) {
  const blocks = String(text || "").trim().split(/\n{2,}/);
  return blocks.flatMap((block) => {
    const lines = block.split("\n").filter((line) => line.trim());
    if (!lines.length) return [];
    if (lines.length > 2 && lines[0].includes("|") && /^[\s|:-]+$/.test(lines[1])) {
      return h("div", { class: "overflow-x-auto" }, h("table", { class: "w-full text-left text-sm" },
        h("thead", {}, h("tr", {}, cells(lines[0]).map((cell) => h("th", { class: "border-b-2 border-ink py-1 pr-3" }, inline(cell))))),
        h("tbody", {}, lines.slice(2).map((line) => h("tr", {}, cells(line).map((cell) => h("td", { class: "border-b border-line py-1 pr-3 align-top" }, inline(cell))))))));
    }
    const out = [];
    for (const line of lines) {
      const item = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
      const numbered = /^\s*\d+[.)]/.test(line);
      if (item) {
        const tag = numbered ? "ol" : "ul";
        if (out.at(-1)?.localName !== tag) out.push(h(tag, { class: `pl-5 space-y-1 ${numbered ? "list-decimal" : "list-disc"}` }));
        out.at(-1).append(h("li", {}, inline(item[1])));
      } else if (/^#{1,6}\s/.test(line)) out.push(h("p", { class: "font-bold" }, inline(line.replace(/^#+\s*/, ""))));
      else if (out.at(-1)?.localName === "p" && !out.at(-1).classList.contains("font-bold")) out.at(-1).append(h("br"), ...inline(line));
      else out.push(h("p", {}, inline(line)));
    }
    return out;
  });
}
