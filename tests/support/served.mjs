// Lets tests import page modules straight from src/. On a built site shared code lies next
// to the page, in lib/, kit/ and runtime/; here those folders have homes of their own.

import { register } from "node:module";

const hooks = `
const MOVES = [
  [/\\/src\\/(?:site|desk-kit\\/template)\\/lib\\//, "/src/lib/"],
  [/\\/src\\/site\\/kit\\//, "/src/desk-kit/"],
  [/\\/src\\/(?:site\\/|desk-kit\\/template\\/)?runtime\\//, "/vendor/agentic-web/runtime/"],
];
export function resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL) {
    let url = new URL(specifier, context.parentURL).href;
    for (const [from, to] of MOVES) url = url.replace(from, to);
    return next(url, context);
  }
  return next(specifier, context);
}`;

register(`data:text/javascript,${encodeURIComponent(hooks)}`);
