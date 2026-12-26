// Just enough of a browser's page for lib/dom.js to build one, so that a test can read what
// stands on it and press its buttons. Like the real one it turns anything that is no element
// into text, so a list that is put in as it is shows up as "[object Object]".

class Element {
  constructor(name) {
    Object.assign(this, { localName: name, children: [], heard: {}, dataset: {}, attributes: {}, style: { setProperty() {} } });
    if (["input", "select", "textarea"].includes(name)) this.value = "";
    // Everything stands on the page, nothing is hidden below its edge, and a dialog is open at once.
    Object.assign(this, { isConnected: true, scrollHeight: 0, scrollTop: 0, clientHeight: 0 });
    for (const does of ["focus", "scrollTo", "showModal", "close", "remove"]) this[does] = () => {};
  }
  setAttribute(name, value) { this.attributes[name] = value; if (name === "hidden") this.hidden = true; }
  addEventListener(name, hear) { this.heard[name] = hear; }
  append(...parts) { this.children.push(...parts.map((part) => (part instanceof Element ? part : String(part)))); }
  replaceChildren(...parts) { this.children = []; this.append(...parts); }
  get textContent() { return this.children.map((child) => child.textContent ?? child).join(""); }
  set textContent(text) { this.children = [String(text)]; }
  /** Every element below this one that `fits`. */
  all(fits) { return this.children.filter((child) => child instanceof Element).flatMap((child) => [...(fits(child) ? [child] : []), ...child.all(fits)]); }
  querySelector(name) { return this.all((one) => one.localName === name)[0] ?? null; }
}

/** An empty page. It takes the place of the browser's own until the test is over. */
export function emptyPage(t) {
  const [html, head, body] = ["html", "head", "body"].map((name) => new Element(name));
  const names = ["document", "Node", "matchMedia", "ResizeObserver"];
  const before = Object.fromEntries(names.map((name) => [name, globalThis[name]]));
  globalThis.document = { cookie: "", documentElement: html, head, body, title: "", createElement: (name) => new Element(name), createElementNS: (_, name) => new Element(name) };
  globalThis.Node = Element;
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  t.after(() => Object.assign(globalThis, before));
  return {
    /** What somebody reads there, one line for each paragraph, heading and so on. */
    lines: () => body.all((one) => ["h1", "h2", "p", "li", "label"].includes(one.localName) && !one.hidden).map((one) => one.textContent),
    field: (name) => body.all((one) => one.attributes.name === name)[0],
    /** Type into the field whose label has these words. */
    type: (words, text) => { const [field] = body.all((one) => one.localName === "label" && one.textContent.includes(words))[0].all((one) => "value" in one); field.value = text; field.heard.input?.(); },
    press: (words) => body.all((one) => one.localName === "button" && one.textContent.includes(words))[0].heard.click?.(),
    send: () => body.querySelector("form").heard.submit({ preventDefault() {} }),
    text: () => body.textContent,
  };
}
