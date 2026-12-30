/* ============================================================
   proofuni · pages/saved.js
   Saved tracks (#saved): saved folders only, plus a clean
   empty state. Ledger, portfolio, certificates, and backup
   live on the Studio page (#studio, pages/studio.js).
   ============================================================ */

import { isOpen } from "../core/data.js?v=27";
import { state, getSaved, doneMonths } from "../core/state.js?v=27";
import { t } from "../core/i18n.js?v=27";
import { $, refreshIcons, initCoverEntrance } from "../utils/ui.js?v=27";
import { coverHTML } from "./library.js?v=27";

export function renderSaved() {
  const books = getSaved()
    .map((slug) => state.careers.find((c) => c.slug === slug))
    .filter(Boolean);

  $("#savedGrid").innerHTML = books.map((book, i) => coverHTML(book, i)).join("");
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
  initCoverEntrance($("#savedGrid"));
}
