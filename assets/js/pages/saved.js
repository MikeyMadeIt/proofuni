/* ============================================================
   proofuni · pages/saved.js
   Saved tracks (#saved): saved folders only, plus a clean
   empty state. Ledger, portfolio, certificates, and backup
   live on the Studio page (#studio, pages/studio.js).
   ============================================================ */

import { isOpen } from "../core/data.js?v=30";
import { state, getSaved, doneMonths } from "../core/state.js?v=30";
import { t } from "../core/i18n.js?v=30";
import { $, refreshIcons, initCoverEntrance } from "../utils/ui.js?v=30";
import { coverHTML } from "./library.js?v=30";

/** Refresh saved-page subtitle/empty state without touching cards. */
export function syncSavedMeta() {
  const books = getSaved()
    .map((slug) => state.careers.find((c) => c.slug === slug))
    .filter(Boolean);
  $("#savedEmpty").classList.toggle("d-none", books.length > 0);
  $("#savedGrid").classList.toggle("d-none", books.length === 0);
  if (books.length === 0) {
    $("#savedSub").textContent = t("savedSubEmpty");
  } else {
    const shelfProofs = books.reduce((sum, c) => sum + doneMonths(c.slug).length, 0);
    const open = books.filter(isOpen).length;
    $("#savedSub").textContent = t("savedSub", {
      count: books.length,
      trackWord: t(books.length === 1 ? "trackSingular" : "trackPlural"),
      open, proofs: shelfProofs,
      proofWord: t(shelfProofs === 1 ? "proofSingular" : "proofPlural"),
    });
  }
}

/** Unsave on the saved page: fade/scale just that card out, the
    rest of the grid stays put. Falls back to full render if the
    card is not in the DOM. */
export function removeSavedCard(slug) {
  const cover = document.querySelector(`#savedGrid .book-cover[data-slug="${CSS.escape(slug)}"]`);
  const card = cover?.closest(".book");
  if (!card) { renderSaved(); return; }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finish = () => { card.remove(); syncSavedMeta(); };
  if (reduced) { finish(); return; }
  card.style.transition = "opacity .28s ease, transform .28s ease";
  card.style.opacity = "0";
  card.style.transform = "scale(.94) translateY(8px)";
  card.style.pointerEvents = "none";
  setTimeout(finish, 290);
}

export function renderSaved() {
  const books = getSaved()
    .map((slug) => state.careers.find((c) => c.slug === slug))
    .filter(Boolean);

  const grid = $("#savedGrid");
  const instant = grid.dataset.rendered === "1";
  grid.innerHTML = books.map((book, i) => coverHTML(book, i, instant)).join("");
  grid.dataset.rendered = "1";
  $("#savedEmpty").classList.toggle("d-none", books.length > 0);
  $("#savedGrid").classList.toggle("d-none", books.length === 0);

  if (books.length === 0) {
    $("#savedSub").textContent = t("savedSubEmpty");
  } else {
    const shelfProofs = books.reduce((sum, c) => sum + doneMonths(c.slug).length, 0);
    const open = books.filter(isOpen).length;
    $("#savedSub").textContent = t("savedSub", {
      count: books.length,
      trackWord: t(books.length === 1 ? "trackSingular" : "trackPlural"),
      open, proofs: shelfProofs,
      proofWord: t(shelfProofs === 1 ? "proofSingular" : "proofPlural"),
    });
  }
  refreshIcons();
  if (!instant) initCoverEntrance(grid);
}
