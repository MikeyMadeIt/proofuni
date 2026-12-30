/* ============================================================
   proofuni · core/router.js
   Hash routing:
     ""                   → library view
     "#saved"             → saved tracks (folders only)
     "#studio"            → studio overview (ledger + honors)
     "#studio/proofs"     → published proofs
     "#studio/completed"  → completed tracks (certificates)
     "#studio/settings"   → settings (backup, reminder, …)
     "#<slug>"            → book drawer over the current view
   ============================================================ */

import { state } from "./state.js?v=30";
import { $, toast } from "../utils/ui.js?v=30";
import { t } from "./i18n.js?v=30";
import { renderSaved } from "../pages/saved.js?v=30";
import { renderStudio, STUDIO_PAGES } from "../pages/studio.js?v=30";
import { openBook, closeBook, drawerOpenSlug } from "../components/drawer.js?v=30";

/** Hash that returns to the current view (drawer close target). */
export function currentViewHash() {
  if (state.view === "saved") return "#saved";
  if (state.view === "studio") {
    return state.studioPage === "overview" ? "#studio" : `#studio/${state.studioPage}`;
  }
  return "";
}

export function showView(view, studioPage) {
  const changed = state.view !== view;
  const subChanged = view === "studio" && studioPage && state.studioPage !== studioPage;
  state.view = view;
  if (view === "studio" && studioPage) state.studioPage = studioPage;
  $("#libraryView").classList.toggle("d-none", view !== "library");
  $("#savedView").classList.toggle("d-none", view !== "saved");
  $("#studioView").classList.toggle("d-none", view !== "studio");
  $("#privacyView").classList.toggle("d-none", view !== "privacy");
  $("#termsView").classList.toggle("d-none", view !== "terms");
  document.body.dataset.view = view;
  // Full footer on Home; a compact name/links/developer footer
  // everywhere else, so no page ends in empty space.
  /* Footer is home-only (Michael): no footer on Saved/Studio/legal. */
  $("#siteFooter")?.classList.toggle("d-none", view !== "library");
  if (view === "saved") renderSaved();
  if (view === "studio") renderStudio();
  syncNav(view);
  // Page transition: the incoming view rises in (skipped on first paint
  // of the same view, and by the reduced-motion CSS block).
  if (changed || subChanged) {
    const el = $(`#${view}View`);
    if (el) {
      el.classList.remove("view-enter");
      void el.offsetWidth; // restart the animation
      el.classList.add("view-enter");
    }
    window.scrollTo({ top: 0 });
  }
}

/** Sync the UI with location.hash (also runs on first load). */
export function route() {
  const hash = location.hash.replace("#", "");
  if (hash === "privacy" || hash === "terms") {
    closeBook({ pushHash: false });
    showView(hash);
    window.scrollTo({ top: 0 });
  } else if (hash === "saved") {
    closeBook({ pushHash: false });
    showView("saved");
    window.scrollTo({ top: 0 });
  } else if (hash === "studio" || hash.startsWith("studio/")) {
    const sub = hash === "studio" ? "overview" : hash.slice("studio/".length);
    closeBook({ pushHash: false });
    if (STUDIO_PAGES.includes(sub)) {
      showView("studio", sub);
    } else {
      showView("studio", "overview");
      toast(t("toastNoPage"));
    }
    window.scrollTo({ top: 0 });
  } else if (hash && state.careers.some((c) => c.slug === hash)) {
    if (drawerOpenSlug() !== hash) {
      openBook(hash, { pushHash: false, from: currentViewHash() });
    }
  } else {
    closeBook({ pushHash: false });
    showView("library");
    if (hash) toast(t("toastNoPage"));
  }
}

/** Highlight the current page in the header links + bottom nav. */
function syncNav(view) {
  const current = view === "library" ? "home" : view;
  const navIndex = { home: 0, saved: 1, studio: 2 }[current];
  document.querySelector(".bottom-nav")?.style.setProperty("--nav-i", navIndex ?? 0);
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const active = link.dataset.nav === current;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
