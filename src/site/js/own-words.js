// What the page says by itself to a message: the answers that somebody has checked. The demo
// voice says nothing else. A large model gets them as one of the facts and words its own
// answer. A small one, on the visitor's computer, passes them on as they stand.

import { answerTo } from "./several.js";

/** Stands above the known questions that come close to one that the page may have got wrong. */
export const OR_ONE_OF_THESE = "Or do you mean one of these?";

/** What the page says to the known question that comes closest, and what it has taken the visitor's words for. */
export const nearestAnswer = ({ ask, say, isIt } = {}) => (!say ? "" : isIt ? say : `I read that as “${ask}”\n\n${say}`);

/** The answer to the visitor's last message, or "" when the page has none. */
export async function itsAnswer(notebook) {
  const { look, toEach, near, foreign, english, message } = notebook;
  const said = foreign ? english : message;
  if (look || !said) return look;
  if (toEach) return [toEach.say, ...toEach.open.slice(0, 1).map((one) => notebook.leftOver(one))].join("\n\n");
  const says = nearestAnswer(near ?? {}) || await answerTo(said, notebook.asTable);
  return says && near?.isOther && near.asks.length ? `${says}\n\n${OR_ONE_OF_THESE}` : says;
}
