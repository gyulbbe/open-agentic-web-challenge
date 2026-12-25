// How a signed ring gets from the tenant's window to the landlord. A desk is a folder of
// plain files and has no server, so its desk.json says which way is open:
//
//   "madeUp": true                nothing is sent, because there is nobody to send it to
//   "inbox": "https://…"          an address of the landlord's own, which takes it as JSON. It has
//                                 to let the desk's page in when that lies at another address (CORS)
//   "contact": { "email": "…" }   the tenant sends it from their own email program
//
// The kit makes no desk that takes in rings without one of these (make-desk.js).

import { dayWords } from "../lib/dates.js";
import { packLink } from "../lib/ring-terms.js";

export const wayOf = ({ madeUp, inbox }) => (madeUp ? "demo" : inbox ? "inbox" : "email");

/** The desk's own page with the signed ring in the link. It checks the signatures again (desk-page.js). */
export async function checkLink({ ring, yeses }, page) {
  const { homes, moves, window } = ring;
  return `${new URL("./", page).href}#ring=${await packLink({ ring: { homes, moves, window }, yeses })}`;
}

/** Send the ring to the landlord's own address. Throws a sentence for the tenant when it did not arrive. */
export async function post(inbox, message) {
  const answer = await fetch(inbox, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(message), credentials: "omit", referrerPolicy: "origin" }).catch(() => null);
  if (!answer?.ok) throw new Error("Our inbox did not answer, so nothing was handed in. Please try again in a few minutes.");
}

/** The tenant's email to the landlord: its text, and a link that opens it in their own email program. */
export function letter({ name, contact }, { receipt, tenant, ring, link }) {
  const text = [
    `To ${name}`, "",
    `I would like to swap homes in ring ${receipt.code}. Every household in it has signed.`, "",
    `Reference: ${receipt.reference}`, `Name: ${tenant.name}`, `Tenancy number: ${tenant.tenancy}`, "",
    ...ring.moves.map(({ from, to }) => `${from} moves to ${to}`),
    `Between ${dayWords(ring.window.from)} and ${dayWords(ring.window.to)}`, "",
    "Nobody in this ring has paid, or been asked for, money.", "",
    `Check every signature: ${link}`,
  ].join("\r\n");
  const to = encodeURIComponent(contact.email).replace("%40", "@");
  return { text, href: `mailto:${to}?subject=${encodeURIComponent(`Home swap, reference ${receipt.reference}`)}&body=${encodeURIComponent(text)}` };
}
