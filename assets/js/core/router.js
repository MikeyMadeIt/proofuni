/* ============================================================
   proofuni · core/router.js
   Hash routing:
     ""        → library view
     "#saved"  → saved tracks (folders only)
     "#studio" → studio (ledger, portfolio, certificates, backup)
     "#<slug>" → book drawer over the current view
   ============================================================ */

import { state } from "./state.js?v=19";
import { $, toast } from "../utils/ui.js?v=19";
import { t } from "./i18n.js?v=19";
import { renderSaved } from "../pages/saved.js?v=19";
import { renderStudio } from "../pages/studio.js?v=19";
import { openBook, closeBook, drawerOpenSlug } from "../components/drawer.js?v=19";

export function showView(view) {
  const changed = state.view !== view;
  state.view = view;
  $("#libraryView").classList.toggle("d-none", view !== "library");
  $("#savedView").classList.toggle("d-none", view !== "saved");
  $("#studioView").classList.toggle("d-none", view !== "studio");
  $("#privacyView").classList.toggle("d-none", view !== "privacy");
  $("#termsView").classList.toggle("d-none", view !== "terms");
  if (view === "saved") renderSaved();
  if (view === "studio") renderStudio();
  syncNav(view);
  // Page transition: the incoming view rises in (skipped on first paint
  // of the same view, and by the reduced-motion CSS block).
  if (changed) {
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
  } else if (hash === "saved" || hash === "studio") {
    closeBook({ pushHash: false });
    showView(hash);
    window.scrollTo({ top: 0 });
  } else if (hash && state.careers.some((c) => c.slug === hash)) {
    if (drawerOpenSlug() !== hash) {
      openBook(hash, { pushHash: false, from: state.view === "saved" || state.view === "studio" ? "#" + state.view : "" });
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
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const active = link.dataset.nav === current;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
