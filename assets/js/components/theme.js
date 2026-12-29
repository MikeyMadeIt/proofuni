/* ============================================================
   proofuni · components/theme.js
   Light/dark theme toggle. The initial theme is set inline in
   index.html (before paint); this module handles switching and
   persistence (proofuni_theme).
   ============================================================ */

import { LS } from "../core/state.js?v=3";
import { $, refreshIcons } from "../utils/ui.js?v=3";

const META_COLORS = { light: "#faf7f1", dark: "#14110e" };

export function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.bsTheme = theme; // Bootstrap components
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", META_COLORS[theme]);

  const toggle = $("#themeToggle");
  if (toggle) {
    // Show the icon for where you'll go: moon in light, sun in dark.
    toggle.innerHTML = `<i data-lucide="${theme === "dark" ? "sun" : "moon"}"></i>`;
    toggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    refreshIcons();
  }
}

export function initTheme() {
  applyTheme(currentTheme());
  $("#themeToggle").addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    try { localStorage.setItem(LS.theme, next); } catch { /* private mode */ }
    applyTheme(next);
  });
}
