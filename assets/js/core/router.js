/* ============================================================
   proofuni · core/router.js
   Hash routing:
     ""        → library view
     "#saved"  → saved-books page
     "#<slug>" → book drawer over the current view
   ============================================================ */

import { state } from "./state.js";
import { $ } from "../utils/ui.js";
import { renderSaved } from "../pages/saved.js";
import { openBook, closeBook, drawerOpenSlug } from "../components/drawer.js";

export function showView(view) {
  state.view = view;
  $("#libraryView").classList.toggle("d-none", view !== "library");
  $("#savedView").classList.toggle("d-none", view !== "saved");
  if (view === "saved") renderSaved();
}

/** Sync the UI with location.hash (also runs on first load). */
export function route() {
  const hash = location.hash.replace("#", "");
  if (hash === "saved") {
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
