// "AI model settings": who answers, a script or the visitor's own model. The key goes from
// the browser straight to the provider whose address stands here, and never to this site.
// Where it stays is decided in key-store.js.

import { h } from "../dom.js";
import { API_KEY_PROVIDERS, providerForApiKey } from "../../runtime/ui.js";
import { OtariConnect } from "../../runtime/otari-connect.js";
import { OpenRouterConnect } from "../../runtime/openrouter-connect.js";
import { KeyStore } from "./key-store.js";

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
    const keyField = field({ type: "password", value: key, placeholder: "Paste a key from your provider", "data-agent-check": "key" });
    const routerField = field({ type: "url", value: router, placeholder: "https://…/v1" });
    const modelField = field({ type: "text", value: model, placeholder: "The name your provider uses" });
    const keep = h("input", { type: "checkbox", checked: KeyStore.isKept, class: "size-5 accent-accent" });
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
    const place = h("details", { class: "space-y-3", open: Boolean(router) },
      h("summary", { class: "cursor-pointer font-bold" }, "Provider address and model"),
      h("div", { class: "space-y-3 pt-3" },
        label("Provider address (OpenAI-compatible)", routerField),
        label("Model", modelField),
        h("button", { type: "button", class: "link text-left", onclick: () => { fill({ router: "http://localhost:11434/v1", model: "" }); modelField.focus(); tell("Ollama has to allow this page: set OLLAMA_ORIGINS to this site's address. If the browser asks whether this page may reach your computer or your network, allow that too."); } }, "Use a model on this computer (Ollama)")));
    const save = async () => {
      const wanted = { key: keyField.value.trim(), router: routerField.value.trim().replace(/\/$/, ""), model: modelField.value.trim(), keep: keep.checked };
      const address = parse(wanted.router);
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(address?.hostname);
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
          connect("Otari", "By Mozilla.ai. No key to paste.", () => otari("us"))),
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
    showReceiver();
    this.dialog.addEventListener("close", () => this.dialog.remove());
    document.body.append(this.dialog);
    this.dialog.showModal();
    keyField.focus();
  }
}
