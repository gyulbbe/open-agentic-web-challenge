// "AI model settings": who answers, a script or the visitor's own model. The key is kept
// for this tab, or in this browser when the visitor asks for that, and is never sent to
// this site: the runtime posts it straight to the provider named here.

import { h } from "../dom.js";
import { API_KEY_PROVIDERS, providerForApiKey } from "../../runtime/ui.js";
import { OtariConnect } from "../../runtime/otari-connect.js";
import { OpenRouterConnect } from "../../runtime/openrouter-connect.js";

export class SettingsDialog {
  constructor(room, { siteName }) {
    this.room = room;
    this.siteName = siteName;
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
    const keep = h("input", { type: "checkbox", class: "size-5 accent-accent" });
    const fill = (provider) => { routerField.value = provider.router; modelField.value = provider.model; };
    keyField.addEventListener("input", () => {
      const provider = providerForApiKey(keyField.value);
      if (provider && !API_KEY_PROVIDERS.some((one) => one.router === routerField.value && one.name === provider.name)) { fill(provider); tell(`This looks like a key from ${provider.name}.`); }
    });
    const label = (text, input) => h("label", { class: "block" }, h("span", { class: "block font-bold mb-1" }, text), input);
    const connect = (name, note, start) => h("button", { type: "button", class: "button-quiet text-left", onclick: start }, h("span", { class: "block font-bold" }, `Connect with ${name}`), h("span", { class: "block text-sm font-normal" }, note));
    const save = async () => {
      const wanted = { key: keyField.value.trim(), router: routerField.value.trim().replace(/\/$/, ""), model: modelField.value.trim(), keep: keep.checked };
      const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(wanted.router);
      if (!wanted.key && !local) { tell("Paste a key first, or keep the demo voice.", "warn"); return; }
      if (local && !wanted.model) { tell("Type the name of the model that runs on your computer.", "warn"); return; }
      tell("Starting…");
      try {
        // Local servers want some key in the header, although they do not check it.
        await this.room.useOwnModel({ ...wanted, key: wanted.key || "local" });
        this.dialog.close();
      } catch (error) { tell(String(error.message || error), "warn"); }
    };
    this.dialog = h("dialog", { class: "sheet max-w-xl", "aria-labelledby": "settings-title" },
      h("div", { class: "space-y-5" },
        h("div", { class: "flex items-start justify-between gap-4" },
          h("h2", { id: "settings-title", class: "font-display text-2xl", tabindex: "-1" }, "AI model settings"),
          h("button", { type: "button", class: "button-quiet", onclick: () => this.dialog.close() }, "Close")),
        h("p", {}, this.room.isDemo
          ? "The demo voice answers now. It is a script that uses the real tools, so you can try everything for free. For free conversation, bring a model."
          : "Your own model answers now."),
        h("div", { class: "grid sm:grid-cols-2 gap-3" },
          connect("OpenRouter", "Has free models. No key to paste.", () => OpenRouterConnect.connect(this.siteName, tell)),
          connect("Otari", "By Mozilla.ai. No key to paste.", () => OtariConnect.connect(tell))),
        label("Or paste a key", keyField),
        h("p", { class: "text-sm" }, "Get a key: ", API_KEY_PROVIDERS.filter((one) => one.button !== false).flatMap((one, i) => [i ? ", " : "", h("a", { class: "link", href: one.keyUrl, target: "_blank", rel: "noopener noreferrer" }, one.name)]), "."),
        h("details", { class: "space-y-3", open: Boolean(router) },
          h("summary", { class: "cursor-pointer font-bold" }, "Provider address and model"),
          h("div", { class: "space-y-3 pt-3" },
            label("Provider address (OpenAI-compatible)", routerField),
            label("Model", modelField),
            h("button", { type: "button", class: "link text-left", onclick: () => { routerField.value = "http://localhost:11434/v1"; modelField.focus(); tell("Ollama also has to allow this page: set OLLAMA_ORIGINS to this site's address."); } }, "Use a model on this computer (Ollama)"))),
        h("label", { class: "flex gap-3 items-center" }, keep, "Keep this key in this browser after I close the tab"),
        h("p", { class: "text-sm" }, "Your key and your messages go from this browser straight to that provider. This site never receives them."),
        report,
        h("div", { class: "flex flex-wrap gap-3" },
          h("button", { type: "button", class: "button", "data-agent-check": "key-save", onclick: save }, "Save and use this model"),
          this.room.isDemo ? null : h("button", { type: "button", class: "button-quiet", onclick: async () => { await this.room.useDemo(); this.dialog.close(); } }, "Go back to the demo voice"))));
    this.dialog.addEventListener("close", () => this.dialog.remove());
    document.body.append(this.dialog);
    this.dialog.showModal();
    keyField.focus();
  }
}
