// A small helper to build page elements. Text always goes in as text, never as HTML, so
// nothing a stranger wrote can become part of the page's code.

const SVG = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set(["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "defs", "clipPath", "use", "symbol", "title", "desc", "marker", "pattern", "linearGradient", "stop", "textPath", "animateMotion", "mpath"]);

/**
 * Make an element.
 *
 * @param {string} tag the tag name; SVG tags are made in the SVG namespace
 * @param {object} props attributes; "class", "onclick" and other handlers, "dataset",
 *   "style" as an object of CSS properties, and booleans work as you would expect
 * @param {...*} children elements, text, lists of both; null and false are skipped
 */
export function h(tag, props = {}, ...children) {
  const isSvg = SVG_TAGS.has(tag) && !(tag === "title" && props?.html);
  const element = isSvg ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [name, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith("on") && typeof value === "function") element.addEventListener(name.slice(2), value);
    else if (name === "dataset") Object.assign(element.dataset, value);
    else if (name === "style") for (const [key, one] of Object.entries(value)) element.style.setProperty(key, one);
    else if (name === "value" && "value" in element) element.value = value;
    else element.setAttribute(name, value === true ? "" : String(value));
  }
  add(element, children);
  return element;
}

function add(element, children) {
  for (const child of children) {
    if (Array.isArray(child)) add(element, child);
    else if (child !== null && child !== undefined && child !== false) element.append(child instanceof Node ? child : String(child));
  }
}

/** Replace what is inside an element. */
export function fill(element, ...children) {
  element.replaceChildren();
  add(element, children);
  return element;
}
