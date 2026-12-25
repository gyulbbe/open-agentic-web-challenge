// Where a visitor's key stays: in this tab, and in this browser only when they ask for that.
// Left alone, the runtime keeps the key of every sign-in in the browser. On localhost it also
// copies what is kept into a cookie, which every other local site would receive.

import { canUseByokCookie, deleteByokProfile, getSelectedByokProfile, loadByokStore, loadTabByokSetup, saveTabByokSetup, upsertByokProfile } from "../../runtime/byok.js";

const NONE = { key: "", router: "", model: "" };
const COOKIE = "nsweb_byok_profiles_v1";
/** A sign-in leaves the page and comes back, so the tab has to remember the visitor's choice. */
const CHOICE = "round-the-houses-keep-key";

export class KeyStore {
  /** This tab's setup, or the kept one. A key without its provider's address is not used. */
  static load() {
    const setup = loadTabByokSetup();
    return setup.key && !setup.router ? NONE : setup;
  }

  /** True when a setup is still here after the tab closes. */
  static get isKept() {
    return Boolean(getSelectedByokProfile());
  }

  /** Use this setup in this tab. With `keep` it also stays in this browser, in place of the last one. */
  static save({ key, router, model }, keep) {
    KeyStore.forget();
    saveTabByokSetup({ key, router, model });
    if (keep) upsertByokProfile({ name: "My model", key, router, model });
    KeyStore.dropCookie();
  }

  /** Forget every key, in this tab and in this browser. */
  static forget() {
    for (const { id } of loadByokStore().profiles) deleteByokProfile(id);
    saveTabByokSetup(NONE);
    KeyStore.dropCookie();
  }

  /** Before a sign-in: note whether its key may stay in this browser. */
  static choose(keep) {
    try { sessionStorage.setItem(CHOICE, keep ? "keep" : ""); } catch { /* The sign-in says so itself. */ }
  }

  /** After a sign-in: do with its key what the visitor chose. */
  static settle() {
    const keep = sessionStorage.getItem(CHOICE) === "keep";
    sessionStorage.removeItem(CHOICE);
    KeyStore.save(loadTabByokSetup(), keep);
  }

  static dropCookie() {
    if (canUseByokCookie()) document.cookie = `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}
