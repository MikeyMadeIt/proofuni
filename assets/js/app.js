/* ============================================================
   proofuni · app.js — entry point
   Wires the modules together. Code is categorized by folder:
     core/        state + localStorage, data loading, hash router
     components/  theme toggle, book drawer, Student ID
     pages/       library view, saved-books page
     utils/       DOM/icon/toast helpers, custom dropdown
   ============================================================ */

import { LS, state } from "./core/state.js?v=10";
import { loadCareers } from "./core/data.js?v=10";
import { route, showView } from "./core/router.js?v=10";
import { $, refreshIcons, initReveal } from "./utils/ui.js?v=10";
import { initTheme } from "./components/theme.js?v=10";
import { renderLibrary, renderTabs, renderStats, renderSavedBadge, renderContinue, bindLibraryControls } from "./pages/library.js?v=10";
import { renderSaved } from "./pages/saved.js?v=10";
import { openBook, closeBook, toggleSaved, bindDrawer } from "./components/drawer.js?v=10";
import { initStudentId } from "./components/student-id.js?v=10";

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
const bootStarted = performance.now();
function hideLoading() {
  const el = $("#loadingScreen");
  if (!el || el.classList.contains("done")) return;
  const wait = Math.max(0, 550 - (performance.now() - bootStarted));
  setTimeout(() => { el.classList.add("done"); setTimeout(() => el.remove(), 600); }, wait);
}

async function init() {
  setTimeout(hideLoading, 2600); // never trap the user behind the splash
  initTheme();
  bindChrome();
  bindLibraryControls();
  bindDrawer();
  bindGrid("#libraryGrid");
  bindGrid("#savedGrid");
  window.addEventListener("hashchange", route);

  // Saved/progress changed somewhere → refresh every surface.
  document.addEventListener("proofuni:open", (e) => openBook(e.detail));
  document.addEventListener("proofuni:changed", () => {
    renderLibrary();
    renderStats();
    renderContinue();
    renderSavedBadge();
    if (state.view === "saved") renderSaved();
    initReveal();
  });

  try {
    state.careers = await loadCareers();
  } catch (err) {
    $("#libraryGrid").innerHTML =
      `<p class="text-danger">Could not load the library data. Please refresh.</p>`;
    console.error(err);
    hideLoading();
    return;
  }

  renderTabs();
  renderLibrary();
  renderStats();
  renderContinue();
  renderSavedBadge();
  refreshIcons();
  initReveal();
  initStudentId(state.careers);
  route(); // honor deep links: #saved, #privacy, #terms, or #<slug>
  hideLoading();
}

init();
