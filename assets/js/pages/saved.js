/* ============================================================
   proofuni · pages/saved.js
   Your proof board (#saved): saved tracks, overall proof
   progress across every open track, and an empty state.
   ============================================================ */

import { isOpen } from "../core/data.js?v=7";
import { state, getSaved, doneMonths, totalProofs } from "../core/state.js?v=7";
import { $, refreshIcons } from "../utils/ui.js?v=7";
import { coverHTML } from "./library.js?v=7";

export function renderSaved() {
  const savedSlugs = getSaved();
  const books = savedSlugs
    .map((slug) => state.careers.find((c) => c.slug === slug))
    .filter(Boolean);

  $("#savedGrid").innerHTML = books.map(coverHTML).join("");
  $("#savedEmpty").classList.toggle("d-none", books.length > 0);
  $("#savedGrid").classList.toggle("d-none", books.length === 0);

  const openCount = state.careers.filter(isOpen).length;
  const proofs = totalProofs();
  const possible = openCount * 12;
  const pct = possible ? Math.round((proofs / possible) * 100) : 0;
  $("#overallProgress").innerHTML = `
    <div class="drawer-section" style="margin:0 0 1.6rem">
      <h3><i data-lucide="badge-check"></i> Your proof ledger — ${proofs} of ${possible} proofs (${pct}%)</h3>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" style="width:${pct}%"></div>
      </div>
      <p class="next-step">Every month you finish logs one proof. Twelve proofs on a track make a portfolio you can show anyone.</p>
    </div>`;

  if (books.length === 0) {
    $("#savedSub").textContent = "Tracks you saved for later.";
  } else {
    const shelfProofs = books.reduce((sum, c) => sum + doneMonths(c.slug).length, 0);
    const open = books.filter(isOpen).length;
    $("#savedSub").textContent =
      `${books.length} ${books.length === 1 ? "track" : "tracks"} on your board · ` +
      `${open} open · ${shelfProofs} ${shelfProofs === 1 ? "proof" : "proofs"} logged on them.`;
  }
  refreshIcons();
}
