/* proofuni · components/theme.js — light/dark toggle with a circular
   View Transition expanding from the toggle button (graceful fallback). */
import { LS } from "../core/state.js?v=26";
import { $, refreshIcons } from "../utils/ui.js?v=26";
import { t } from "../core/i18n.js?v=26";

const META_COLORS = { light: "#ffffff", dark: "#000000" };
export function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.bsTheme = theme;
  document.querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", META_COLORS[theme]));
  const toggle = $("#themeToggle");
  if (toggle) {
    toggle.innerHTML = `<i data-lucide="${theme === "dark" ? "sun" : "moon"}"></i>`;
    toggle.setAttribute("aria-label", t(theme === "dark" ? "themeToLight" : "themeToDark"));
    toggle.setAttribute("title", t("toggleTheme"));
    refreshIcons();
  }
}
export function refreshThemeLabels() { applyTheme(currentTheme()); }
/** Set + persist a theme (Settings page segmented control). */
export function setTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  try { localStorage.setItem(LS.theme, next); } catch { /* private mode */ }
  applyTheme(next);
}
export function initTheme() {
  applyTheme(currentTheme());
  const toggle = $("#themeToggle");
  toggle.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    try { localStorage.setItem(LS.theme, next); } catch { /* private mode */ }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduced) { applyTheme(next); return; }
    const rect = toggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "cubic-bezier(.22,.8,.32,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => { /* transition skipped; theme already applied */ });
  });
}
