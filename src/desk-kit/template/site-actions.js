// Gives the desk's own agent its tools on this page. agent-manifest.json names this file.

import { DeskActions } from "./action-definitions.js";
import { Desk } from "./desk-data.js";

export async function registerActions(actions) {
  const { about } = await Desk.load();
  for (const action of DeskActions.reads(about.key)) actions.register(action);
}
