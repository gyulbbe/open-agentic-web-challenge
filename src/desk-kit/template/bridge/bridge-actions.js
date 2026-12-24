// What this desk shares with the agents of other sites. Reads run in a hidden frame on this
// site's own origin and are open to everybody, because they return only what the public
// page shows. Handing in a ring opens this site's own window, where the visitor decides.

import { DeskActions } from "../action-definitions.js";
import { Desk } from "../desk-data.js";
import { HandInWindow } from "./hand-in-window.js";

/** Reads are as public as the page itself. */
const EVERY_SITE = ["*"];

export async function registerActions(actions) {
  const { about } = await Desk.load();
  for (const action of DeskActions.reads(about.key, { availability: "bridge", callerOrigins: EVERY_SITE })) actions.register(action);
  const callers = about.ringCallers || [];
  if (callers.length) actions.register(HandInWindow.definition(callers));
}
