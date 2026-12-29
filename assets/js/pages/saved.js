/* ============================================================
   proofuni · pages/saved.js
   The saved-books page (#saved): your shelf, with progress,
   an empty state, and remove-from-saved via the bookmark.
   ============================================================ */

import { isOpen } from "../core/data.js?v=5";
import { state, getSaved, doneMonths } from "../core/state.js?v=5";
import { $, refreshIcons } from "../utils/ui.js?v=5";
import { coverHTML } from "./library.js?v=5";

export function renderSaved() {
  const savedSlugs = getSaved();
  // Keep shelf order = order saved; ignore slugs that no longer exist.
  const books = savedSlugs
    .map((slug) => state.careers.find((c) => c.slug === slug))
    .filter(Boolean);

  $("#savedGrid").innerHTML = books.map(coverHTML).join("");
  $("#savedEmpty").classList.toggle("d-none", books.length > 0);
  $("#savedGrid").classList.toggle("d-none", books.length === 0);

  if (books.length === 0) {
    $("#savedSub").textContent = "Books you saved for later.";
  } else {
    const proofs = books.reduce((sum, c) => sum + doneMonths(c.slug).length, 0);
    const open = books.filter(isOpen).length;
    $("#savedSub").textContent =
      `${books.length} ${books.length === 1 ? "book" : "books"} on your shelf · ` +
      `${open} open · ${proofs} ${proofs === 1 ? "proof" : "proofs"} logged so far.`;
  }
  refreshIcons();
}
