/* ============================================================
   proofuni · app.js — entry point
   Wires the modules together. Code is categorized by folder:
     core/        state + localStorage, data loading, hash router
     components/  theme toggle, book drawer, Student ID
     pages/       library view, saved-books page
     utils/       DOM/icon/toast helpers, custom dropdown
   ============================================================ */

import { LS, state } from "./core/state.js";
import { loadCareers } from "./core/data.js";
import { route, showView } from "./core/router.js";
import { $, refreshIcons } from "./utils/ui.js";
import { initTheme } from "./components/theme.js";
import { renderLibrary, renderTabs, renderStats, renderSavedBadge, bindLibraryControls } from "./pages/library.js";
import { renderSaved } from "./pages/saved.js";
import { openBook, closeBook, toggleSaved, bindDrawer } from "./components/drawer.js";
import { initStudentId } from "./components/student-id.js";

/* ---------- Book grid clicks (library + saved share this) ---------- */
function bindGrid(gridSelector) {
  const grid = $(gridSelector);
  const from = () => (state.view === "saved" ? "#saved" : "");
  grid.addEventListener("click", (e) => {
    const save = e.target.closest("[data-save]");
    if (save) {
      e.stopPropagation();
      toggleSaved(save.dataset.save);
      return;
    }
    const book = e.target.closest("[data-slug]");
    if (book) openBook(book.dataset.slug, { from: from() });
  });
  grid.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-slug]")) {
      e.preventDefault();
      openBook(e.target.dataset.slug, { from: from() });
    }
  });
}

/* ---------- Banner + brand ---------- */
function bindChrome() {
  let dismissed = false;
  try { dismissed = Boolean(localStorage.getItem(LS.banner)); } catch { /* ignore */ }
  if (!dismissed) $("#followBanner").classList.remove("d-none");
  $("#bannerClose").addEventListener("click", () => {
    try { localStorage.setItem(LS.banner, "1"); } catch { /* ignore */ }
    $("#followBanner").classList.add("d-none");
  });

  $("#brandHome").addEventListener("click", (e) => {
    e.preventDefault();
    closeBook({ pushHash: false });
    history.pushState(null, "", location.pathname + location.search);
    showView("library");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

/* ---------- Init ---------- */
async function init() {
  initTheme();
  bindChrome();
  bindLibraryControls();
  bindDrawer();
  bindGrid("#libraryGrid");
  bindGrid("#savedGrid");
  window.addEventListener("hashchange", route);

  // Saved/progress changed somewhere → refresh every surface.
  document.addEventListener("proofuni:changed", () => {
    renderLibrary();
    renderStats();
    renderSavedBadge();
    if (state.view === "saved") renderSaved();
  });

  try {
    state.careers = await loadCareers();
  } catch (err) {
    $("#libraryGrid").innerHTML =
      `<p class="text-danger">Could not load the library data. Please refresh.</p>`;
    console.error(err);
    return;
  }

  renderTabs();
  renderLibrary();
  renderStats();
  renderSavedBadge();
  refreshIcons();
  initStudentId(state.careers);
  route(); // honor deep links: #saved or #<slug>
}

init();
