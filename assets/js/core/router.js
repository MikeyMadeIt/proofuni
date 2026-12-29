/* ============================================================
   proofuni · core/router.js
   Hash routing:
     ""        → library view
     "#saved"  → saved-books page
     "#<slug>" → book drawer over the current view
   ============================================================ */

import { state } from "./state.js?v=15";
import { $, toast } from "../utils/ui.js?v=15";
import { t } from "./i18n.js?v=15";
import { renderSaved } from "../pages/saved.js?v=15";
import { openBook, closeBook, drawerOpenSlug } from "../components/drawer.js?v=15";

export function showView(view) {
  const changed = state.view !== view;
  state.view = view;
  $("#libraryView").classList.toggle("d-none", view !== "library");
  $("#savedView").classList.toggle("d-none", view !== "saved");
  $("#privacyView").classList.toggle("d-none", view !== "privacy");
  $("#termsView").classList.toggle("d-none", view !== "terms");
  if (view === "saved") renderSaved();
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
  } else if (hash === "saved") {
    closeBook({ pushHash: false });
    showView("saved");
    window.scrollTo({ top: 0 });
  } else if (hash && state.careers.some((c) => c.slug === hash)) {
    if (drawerOpenSlug() !== hash) {
      openBook(hash, { pushHash: false, from: state.view === "library" ? "" : "#" + state.view });
    }
  } else {
    closeBook({ pushHash: false });
    showView("library");
    if (hash) toast(t("toastNoPage"));
  }
}
