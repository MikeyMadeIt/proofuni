/* ============================================================
   proofuni · app.js — entry point
   Wires the modules together. Code is categorized by folder:
     core/        state + localStorage, data loading, hash router
     components/  theme toggle, book drawer, Student ID
     pages/       library view, saved-books page
     utils/       DOM/icon/toast helpers, custom dropdown
   ============================================================ */

import { LS, state } from "./core/state.js?v=31";
import { loadCareers } from "./core/data.js?v=31";
import { route, showView } from "./core/router.js?v=31";
import { $, refreshIcons, initReveal, toast, initHeaderScroll } from "./utils/ui.js?v=31";
import { t, getLang, setLang, applyStaticI18n } from "./core/i18n.js?v=31";
import { initTheme, refreshThemeLabels } from "./components/theme.js?v=31";
import { renderLibrary, renderTabs, renderStats, renderSavedBadge, renderContinue, bindLibraryControls, renderSortSelect, renderSkeleton, syncSaveButtons, syncCover } from "./pages/library.js?v=31";
import { bindExtras } from "./components/extras.js?v=31";
import { renderSaved, removeSavedCard, syncSavedMeta } from "./pages/saved.js?v=31";
import { renderStudio } from "./pages/studio.js?v=31";
import { openBook, closeBook, toggleSaved, bindDrawer, drawerOpenSlug } from "./components/drawer.js?v=31";
import { initStudentId } from "./components/student-id.js?v=31";

/* ---------- Book grid clicks (library + saved share this) ---------- */
function bindGrid(gridSelector) {
  const grid = $(gridSelector);
  const from = () => state.view === "saved" ? "#saved"
    : state.view === "studio"
      ? (state.studioPage === "overview" ? "#studio" : `#studio/${state.studioPage}`)
      : "";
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
}

/* ---------- Language toggle (EN / TL) ---------- */
function renderLangToggle() {
  const lang = getLang();
  const toggle = $("#langToggle");
  if (!toggle) return;
  toggle.setAttribute("aria-label", t("langLabel"));
  toggle.setAttribute("title", t("langLabel"));
  toggle.querySelectorAll(".lang-opt").forEach((opt) => {
    opt.setAttribute("aria-pressed", String(opt.dataset.lang === lang));
  });
}

function applyLanguage() {
  applyStaticI18n();
  renderLangToggle();
  refreshThemeLabels();
  renderTabs();
  renderSortSelect();
  renderLibrary();
  renderStats();
  renderContinue();
  renderSavedBadge();
  if (state.view === "saved") renderSaved();
  if (state.view === "studio") renderStudio();
  const open = drawerOpenSlug();
  if (open) openBook(open, { pushHash: false, preserveScroll: true });
  refreshIcons();
  initReveal();
}

function bindLangToggle() {
  $("#langToggle")?.addEventListener("click", (e) => {
    const opt = e.target.closest(".lang-opt");
    if (!opt || opt.dataset.lang === getLang()) return;
    setLang(opt.dataset.lang);
    applyLanguage();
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

  document.querySelectorAll('[data-nav="home"]').forEach((link) =>
    link.addEventListener("click", (e) => {
      e.preventDefault();
      closeBook({ pushHash: false });
      history.pushState(null, "", location.pathname + location.search);
      showView("library");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }));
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
  const wait = Math.max(0, 1250 - (performance.now() - bootStarted));
  setTimeout(() => { el.classList.add("done"); setTimeout(() => el.remove(), 600); }, wait);
}

async function init() {
  setTimeout(hideLoading, 2600); // never trap the user behind the splash
  initTheme();
  applyStaticI18n();
  renderLangToggle();
  bindLangToggle();
  bindChrome();
  bindLibraryControls();
  bindDrawer();
  bindExtras();
  initHeaderScroll();
  renderSkeleton();
  bindGrid("#libraryGrid");
  bindGrid("#savedGrid");
  window.addEventListener("hashchange", route);

  // Saved/progress changed somewhere → refresh every surface.
  document.addEventListener("proofuni:open", (e) => openBook(e.detail));
  document.addEventListener("proofuni:lang", (e) => {
    if (e.detail === getLang()) return;
    setLang(e.detail);
    applyLanguage();
  });
  document.addEventListener("proofuni:changed", (e) => {
    const detail = e.detail || {};
    // Smooth path: patch only what changed. Full grid re-renders
    // made save/unsave and proof-logging flash + re-animate every
    // cover and lose the scroll feel.
    if (detail.type === "saved") {
      syncSaveButtons(detail.slug);
      renderSavedBadge();
      if (state.view === "saved") {
        if (detail.removed) removeSavedCard(detail.slug);
        else renderSaved();
      }
      return;
    }
    if (detail.type === "progress") {
      if (detail.slug) syncCover(detail.slug);
      renderStats();
      renderContinue();
      renderSavedBadge();
      if (state.view === "saved") syncSavedMeta();
      if (state.view === "studio") renderStudio();
      return;
    }
    if (detail.type === "studio") {
      renderSavedBadge();
      if (state.view === "studio") renderStudio();
      return;
    }
    if (detail.type === "close") {
      renderStats();
      renderContinue();
      renderSavedBadge();
      return;
    }
    renderLibrary();
    renderStats();
    renderContinue();
    renderSavedBadge();
    if (state.view === "saved") renderSaved();
    if (state.view === "studio") renderStudio();
    initReveal();
  });

  try {
    state.careers = await loadCareers();
  } catch (err) {
    $("#libraryGrid").innerHTML =
      `<div class="empty-state"><h2>${t("dataLoadError")}</h2>
       <button class="btn btn-ink btn-sm" type="button" id="retryLoad">${t("retry")}</button></div>`;
    $("#retryLoad")?.addEventListener("click", () => location.reload());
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
  route(); // honor deep links: #saved, #studio, #privacy, #terms, or #<slug>
  try { initStudentId(state.careers); }
  catch (err) { console.error("Student ID unavailable:", err); }
  hideLoading();
  try {
    if (sessionStorage.getItem("proofuni_imported")) {
      sessionStorage.removeItem("proofuni_imported");
      setTimeout(() => toast(t("backupImported")), 700);
    }
    if (sessionStorage.getItem("proofuni_reset")) {
      sessionStorage.removeItem("proofuni_reset");
      setTimeout(() => toast(t("resetDone")), 700);
    }
  } catch { /* ignore */ }
}

init();
