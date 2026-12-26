// Just enough of a browser's page for lib/dom.js to build one, so that a test can read what
// stands on it and press its buttons. Like the real one it turns anything that is no element
// into text, so a list that is put in as it is shows up as "[object Object]".

class Element {
  constructor(name) {
    Object.assign(this, { localName: name, children: [], heard: {}, dataset: {}, attributes: {}, style: { setProperty() {} } });
    if (["input", "select", "textarea"].includes(name)) this.value = "";
  }
  setAttribute(name, value) { this.attributes[name] = value; if (name === "hidden") this.hidden = true; }
  addEventListener(name, hear) { this.heard[name] = hear; }
  append(...parts) { this.children.push(...parts.map((part) => (part instanceof Element ? part : String(part)))); }
  replaceChildren(...parts) { this.children = []; this.append(...parts); }
  focus() {}
  get textContent() { return this.children.map((child) => child.textContent ?? child).join(""); }
  set textContent(text) { this.children = [String(text)]; }
  /** Every element below this one that `fits`. */
  all(fits) { return this.children.filter((child) => child instanceof Element).flatMap((child) => [...(fits(child) ? [child] : []), ...child.all(fits)]); }
  querySelector(name) { return this.all((one) => one.localName === name)[0] ?? null; }
}

/** An empty page. It takes the place of the browser's own until the test is over. */
export function emptyPage(t) {
  const [html, head, body] = ["html", "head", "body"].map((name) => new Element(name));
  const before = { document: globalThis.document, Node: globalThis.Node };
  globalThis.document = { documentElement: html, head, body, title: "", createElement: (name) => new Element(name), createElementNS: (_, name) => new Element(name) };
  globalThis.Node = Element;
  t.after(() => Object.assign(globalThis, before));
  return {
    /** What somebody reads there, one line for each paragraph, heading and so on. */
    lines: () => body.all((one) => ["h1", "h2", "p", "li", "label"].includes(one.localName) && !one.hidden).map((one) => one.textContent),
    field: (name) => body.all((one) => one.attributes.name === name)[0],
    press: (words) => body.all((one) => one.localName === "button" && one.textContent.includes(words))[0].heard.click?.(),
    send: () => body.querySelector("form").heard.submit({ preventDefault() {} }),
    text: () => body.textContent,
  };
}
