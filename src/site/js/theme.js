// Day and night. The page follows the computer's setting until somebody presses the button.

const root = document.documentElement;
const button = document.querySelector("#theme");
const read = () => { try { return localStorage.getItem("theme"); } catch { return null; } };

function show(theme) {
  root.dataset.theme = theme;
  if (button) button.textContent = theme === "night" ? "Day" : "Night";
}

show(read() || (matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "day"));
button?.addEventListener("click", () => {
  const theme = root.dataset.theme === "night" ? "day" : "night";
  try { localStorage.setItem("theme", theme); } catch { /* The choice then lasts for this page only. */ }
  show(theme);
});
