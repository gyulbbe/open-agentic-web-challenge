// "AI model settings": who answers, a script or the visitor's own model. The key goes from
// the browser straight to the provider whose address stands here, and never to this site.
// Where it stays is decided in key-store.js.

import { h } from "../dom.js";
import { moreBelow } from "../more-below.js";
import { API_KEY_PROVIDERS, providerForApiKey } from "../../runtime/ui.js";
import { OtariConnect } from "../../runtime/otari-connect.js";
import { OpenRouterConnect } from "../../runtime/openrouter-connect.js";
import { KeyStore } from "./key-store.js";
import { isThisComputer } from "./provider.js";

/** The programs that run a model on somebody's own computer, and where each of them answers. */
const LOCAL = { Ollama: "http://localhost:11434/v1", "LM Studio": "http://localhost:1234/v1" };

/** The first of them that lets this page in, with the names of its models. Null when none does. */
export const findLocal = (get = fetch) => Promise.any(Object.entries(LOCAL).map(async ([name, router]) => {
  const answer = await get(`${router}/models`, { signal: AbortSignal.timeout(60_000) });
  const { data } = await answer.json();
  return { name, router, models: data.map(({ id }) => String(id)).filter((id) => !/embed/i.test(id)) };
})).catch(() => null);

/** What somebody typed, as an address, or null. */
const parse = (text) => { try { return new URL(text); } catch { return null; } };

export class SettingsDialog {
  /** `onSaved` hears where the messages go from now on. */
  constructor(room, { siteName, onSaved = () => {} }) {
    this.room = room;
    this.siteName = siteName;
    this.onSaved = onSaved;
  }

  open() {
    if (this.dialog?.isConnected) { this.dialog.querySelector("input").focus(); return; }
    const { key = "", router = "", model = "" } = this.room.setup || {};
    const report = h("p", { role: "status", class: "min-h-6 font-bold" });
    const tell = (text, kind) => { report.textContent = text; report.className = `min-h-6 font-bold ${kind === "warn" ? "text-warn" : ""}`; };
    const field = (props) => h("input", { class: "field font-mono", autocomplete: "off", spellcheck: "false", ...props });
    // Ids and no names: a field without a name can never end up in an address.
    const keyField = field({ id: "provider-key", type: "password", value: key, placeholder: "Paste a key from your provider", "data-agent-check": "key" });
    const routerField = field({ id: "provider-address", type: "url", value: router, placeholder: "https://…/v1" });
    const modelField = field({ id: "provider-model", type: "text", value: model, placeholder: "The name your provider uses" });
    const keep = h("input", { type: "checkbox", id: "keep-key", checked: KeyStore.isKept, class: "size-5 accent-accent" });
    const receiver = h("strong", { class: "wrap-anywhere" });
    const fill = (one) => { routerField.value = one.router; modelField.value = one.model; showReceiver(); };
    const showReceiver = () => { receiver.textContent = parse(routerField.value)?.host || "the provider you choose"; };
    routerField.addEventListener("input", showReceiver);
    // An address was filled in for one provider's key. The key of another must not go there.
    let known = providerForApiKey(key);
    keyField.addEventListener("input", () => {
      const provider = providerForApiKey(keyField.value);
      if (provider === known) return;
      known = provider;
      fill(provider || { router: "", model: "" });
      tell(provider ? `This looks like a key from ${provider.name}.` : "");
    });
    const label = (text, input) => h("label", { class: "block" }, h("span", { class: "block font-bold mb-1" }, text), input);
    // An Otari account belongs to one region, and each region has its own sign-in.
    const otari = (region) => { KeyStore.choose(keep.checked); OtariConnect.connect(tell, region); };
    const connect = (name, note, start) => h("button", { type: "button", class: "button-quiet text-left", onclick: start }, h("span", { class: "block font-bold" }, `Connect with ${name}`), h("span", { class: "block text-sm font-normal" }, note));
    const models = h("div", { class: "flex flex-wrap items-center gap-2 empty:hidden" });
    /** A model on this computer needs no key. Its server tells which ones there are, if it lets this page in. */
    const useLocal = async () => {
      place.open = true;
      // The key of a provider is not for a program on this computer.
      keyField.value = "";
      known = providerForApiKey("");
      fill({ router: LOCAL.Ollama, model: "" });
      models.replaceChildren();
      tell("Looking for a model on this computer…");
      const found = await findLocal();
      if (!this.dialog?.isConnected || routerField.value !== LOCAL.Ollama) return;
      if (!found) { tell(`No model answers this page. Start Ollama or LM Studio first, and let it accept this site: for Ollama, set OLLAMA_ORIGINS to ${location.origin}. If the browser asks whether this page may reach your computer, allow that too.`, "warn"); return; }
      const [only, ...others] = found.models;
      fill({ router: found.router, model: others.length ? "" : only ?? "" });
      models.replaceChildren(...(others.length ? found.models.slice(0, 12).map((name) => h("button", { type: "button", class: "chip font-mono", onclick: () => { modelField.value = name; tell("Now save, and this model answers."); } }, name)) : []));
      tell(!only ? `${found.name} answers here, but it has no model yet.` : others.length ? `${found.name} answers here. Which of its models shall it be? It has to be one that can call tools.` : `${found.name} answers here, with one model. Save, and it answers you.`);
      // The model, the answer and the button to save stand at the end.
      this.dialog.scrollTo({ top: this.dialog.scrollHeight });
    };
    const place = h("details", { class: "space-y-3", open: Boolean(router) },
      h("summary", { class: "cursor-pointer font-bold" }, "Provider address and model"),
      h("div", { class: "space-y-3 pt-3" },
        label("Provider address (OpenAI-compatible)", routerField),
        label("Model", modelField), models));
    const save = async () => {
      const wanted = { key: keyField.value.trim(), router: routerField.value.trim().replace(/\/$/, ""), model: modelField.value.trim(), keep: keep.checked };
      const address = parse(wanted.router);
      const local = isThisComputer(address?.hostname);
      const missing = (input, text) => { place.open ||= input !== keyField; input.focus(); tell(text, "warn"); };
      if (!wanted.key && !local) { missing(keyField, "Paste a key first, or keep the demo voice."); return; }
      if (!wanted.router) { missing(routerField, "I cannot tell which provider this key is from. Type the provider's address, so that the key goes there and nowhere else."); return; }
      if (!local && address?.protocol !== "https:") { missing(routerField, "A provider's address starts with https://."); return; }
      if (!wanted.model) { missing(modelField, "Type the name of the model, the way your provider writes it."); return; }
      tell("Starting…");
      try {
        // Local servers want some key in the header, although they do not check it.
        await this.room.useOwnModel({ ...wanted, key: wanted.key || "local" });
        this.dialog.close();
        this.onSaved(`${this.room.connection} Nothing has gone there yet, so your next message shows whether it answers.`);
      } catch (error) { tell(String(error.message || error), "warn"); }
    };
    this.dialog = h("dialog", { class: "sheet max-w-xl", "aria-labelledby": "settings-title" },
      h("div", { class: "space-y-5" },
        h("div", { class: "flex items-start justify-between gap-4" },
          h("h2", { id: "settings-title", class: "font-display text-2xl", tabindex: "-1" }, "AI model settings"),
          h("button", { type: "button", class: "button-quiet", onclick: () => this.dialog.close() }, "Close")),
        h("p", {}, this.room.isDemo
          ? "The demo voice answers now. It is a script that uses the real tools, so you can try everything without a key. To talk freely, bring a model."
          : "Your own model answers now."),
        h("div", { class: "grid sm:grid-cols-2 gap-3" },
          connect("OpenRouter", "No key to paste. Free but often busy, or about 2 cents a visit.", () => { KeyStore.choose(keep.checked); OpenRouterConnect.connect(this.siteName, tell); }),
          connect("Otari", "By Mozilla.ai. No key to paste.", () => otari("us")),
          h("button", { type: "button", class: "button-quiet text-left sm:col-span-2 pointer-coarse:hidden", onclick: useLocal }, h("span", { class: "block font-bold" }, "Use a model on this computer"), h("span", { class: "block text-sm font-normal" }, "Ollama or LM Studio. No key, and what you write stays here."))),
        h("p", { class: "text-sm" }, "Is your Otari account in the EU? ", h("span", { class: "whitespace-nowrap" }, h("button", { type: "button", class: "link", onclick: () => otari("eu") }, "Connect there"), ".")),
        label("Or paste a key", keyField),
        h("p", { class: "text-sm" }, "Get a key: ", API_KEY_PROVIDERS.filter((one) => one.button !== false).flatMap((one, i) => [i ? ", " : "", h("a", { class: "link", href: one.keyUrl, target: "_blank", rel: "noopener noreferrer" }, one.name)]), "."),
        place,
        h("label", { class: "flex gap-3 items-center" }, keep, "Keep the key in this browser after I close the tab"),
        h("p", { class: "text-sm" }, "Your key and your messages go from this browser straight to ", receiver, ". This site never receives them."),
        report,
        h("div", { class: "flex flex-wrap gap-3" },
          h("button", { type: "button", class: "button", "data-agent-check": "key-save", onclick: save }, "Save and use this model"),
          this.room.isDemo && !KeyStore.isKept ? null : h("button", { type: "button", class: "button-quiet", onclick: async () => { await this.room.useDemo(); this.dialog.close(); } }, "Forget the key, and use the demo voice"))));
    this.dialog.append(h("div", { class: "sticky -bottom-6" }, moreBelow(this.dialog, "bottom-0").sign));
    showReceiver();
    this.dialog.addEventListener("close", () => this.dialog.remove());
    document.body.append(this.dialog);
    this.dialog.showModal();
    keyField.focus();
  }
}
