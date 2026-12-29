/* ============================================================
   proofuni · core/router.js
   Hash routing:
     ""        → library view
     "#saved"  → saved-books page
     "#<slug>" → book drawer over the current view
   ============================================================ */

import { state } from "./state.js?v=4";
import { $ } from "../utils/ui.js?v=4";
import { renderSaved } from "../pages/saved.js?v=4";
import { openBook, closeBook, drawerOpenSlug } from "../components/drawer.js?v=4";

export function showView(view) {
  state.view = view;
  $("#libraryView").classList.toggle("d-none", view !== "library");
  $("#savedView").classList.toggle("d-none", view !== "saved");
  $("#privacyView").classList.toggle("d-none", view !== "privacy");
  $("#termsView").classList.toggle("d-none", view !== "terms");
  if (view === "saved") renderSaved();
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
      openBook(hash, { pushHash: false, from: state.view === "saved" ? "#saved" : "" });
    }
  } else {
    closeBook({ pushHash: false });
    showView("library");
  }
}
