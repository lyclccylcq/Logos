export function applyTheme(dark) {
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  const tint = document.querySelector('meta[name="theme-color"]');
  if (tint) {
    const background = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (background) tint.setAttribute("content", background);
  }
}
