// Most of these tests never open the page itself. A name that a module uses and forgets to
// import would only show there, as an answer that does not come. So this looks at the text.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const folder = (path) => readdirSync(new URL(`../${path}`, import.meta.url), { recursive: true }).filter((one) => /\.m?js$/.test(one) && !/node_modules/.test(one)).map((one) => `${path}${one.replaceAll("\\", "/")}`);
const files = ["src/", "scripts/"].flatMap(folder);

/** What starts like this ends like that, and holds no names of ours: comments, texts, patterns. */
const SKIP = [/\/\*[\s\S]*?\*\//y, /\/\/.*/y, /"(?:\\.|[^"\\])*"/y, /'(?:\\.|[^'\\])*'/y];
/** Code without anything that could start one of them. */
const PLAIN = /[^"'`/{}]+/y;
const PATTERN = /\/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\[\n])+\/[a-z]*/y;

/** The code of a module by itself. What stands in a template's ${…} is code too. */
function codeOf(source) {
  let code = "";
  const inside = [];
  for (let i = 0; i < source.length;) {
    if (inside.at(-1) === "`") {
      if (source.startsWith("${", i)) { inside.push("${"); code += " ("; i += 2; } else { if (source[i] === "`") inside.pop(); i += source[i] === "\\" ? 2 : 1; }
      continue;
    }
    PLAIN.lastIndex = i;
    const [plain = ""] = PLAIN.exec(source) ?? [];
    code += plain;
    i += plain.length;
    // A slash after a value divides. Anywhere else it begins a pattern.
    const skip = [...SKIP, ...(/(?:^|[^\w$)\]\s]|\b(?:return|case|of|in|typeof))\s*$/.test(code.slice(-30)) ? [PATTERN] : [])].find((one) => { one.lastIndex = i; return one.test(source); });
    if (skip) { code += " 0 "; i = skip.lastIndex; continue; }
    const one = source[i] ?? "";
    if (one === "{" || one === "`") inside.push(one);
    code += one === "}" && inside.pop() === "${" ? ")" : one === "`" ? " " : one;
    i += 1;
  }
  return code;
}

test("a module imports what it borrows from another one", () => {
  const modules = files.map((path) => [path, codeOf(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"))]);
  // A short name such as "words" is often a variable too, so only the longer ones count.
  const lent = new Set(modules.flatMap(([, code]) => [...code.matchAll(/\bexport (?:async )?(?:const|function\*?|class) ([\w$]+)/g)].map(([, name]) => name)).filter((name) => /[a-z][A-Z]|_|^[A-Z]{3}/.test(name)));
  assert.ok(files.length > 100 && lent.size > 250, "there is something to look at");
  const lost = modules.flatMap(([path, code]) => [...lent].filter((name) => {
    // Not a field, and not the name of one.
    const uses = new RegExp(`(?<![\\w$]|(?<!\\.\\.)\\.)${name}(?![\\w$]|\\s*:)`).test(code);
    const isOwn = new RegExp(`\\bimport\\b[^;]*\\b${name}\\b|\\b(?:const|let|function\\*?|class|static|async|get)\\s+${name}\\b|[({,]\\s*${name}\\s*[,})=]|\\b${name}\\([^()]*\\)\\s*\\{`).test(code);
    return uses && !isOwn;
  }).map((name) => `${path} uses ${name}`));
  assert.deepEqual(lost, []);
});
