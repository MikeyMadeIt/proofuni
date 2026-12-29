/* ============================================================
   proofuni · pages/saved.js
   Your proof board (#saved): saved tracks, overall proof
   progress across every open track, and an empty state.
   ============================================================ */

import { isOpen } from "../core/data.js?v=14";
import { state, getSaved, doneMonths, totalProofs } from "../core/state.js?v=14";
import { $, esc, refreshIcons, copyText } from "../utils/ui.js?v=14";
import { coverHTML } from "./library.js?v=14";

export function renderSaved() {
  const savedSlugs = getSaved();
  const books = savedSlugs
    .map((slug) => state.careers.find((c) => c.slug === slug))
    .filter(Boolean);

  $("#savedGrid").innerHTML = books.map((book, i) => coverHTML(book, i)).join("");
  $("#savedEmpty").classList.toggle("d-none", books.length > 0);
  $("#savedGrid").classList.toggle("d-none", books.length === 0);
  const gridTitle = $("#savedGridTitle");
  gridTitle.classList.toggle("d-none", books.length === 0);
  gridTitle.textContent = books.length === 1 ? "Saved track" : "Saved tracks";

  const openCount = state.careers.filter(isOpen).length;
  const proofs = totalProofs();
  const possible = openCount * 12;
  const pct = possible ? Math.round((proofs / possible) * 100) : 0;
  const level = honorsLevel(proofs);
  const started = state.careers.filter((c) => doneMonths(c.slug).length > 0);
  const finished = state.careers.filter((c) => doneMonths(c.slug).length === 12);
  $("#overallProgress").innerHTML = `
    <div class="drawer-section ledger-card">
      <h3><i data-lucide="badge-check"></i> Your proof ledger — ${proofs} of ${possible} proofs (${pct}%)</h3>
      <div class="honors-row">
        <span class="honors-badge"><i data-lucide="award"></i> ${esc(level.name)}</span>
        <span class="honors-next">${level.next
          ? `${level.next.at - proofs} more to ${esc(level.next.name)}`
          : "Top honors — keep shipping proofs."}</span>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" style="width:${pct}%"></div>
      </div>
      <p class="next-step">Every month you finish logs one proof. Twelve proofs on a track make a portfolio you can show anyone.</p>
      <div class="drawer-actions">
        <button class="btn btn-sm btn-outline-ink" id="shareProgress" type="button">
          <i data-lucide="share-2"></i> Copy my progress summary
        </button>
      </div>
    </div>`;
  $("#shareProgress").addEventListener("click", () => {
    const lines = [
      `My proofuni ledger — ${level.name}`,
      `${proofs} proofs logged across ${started.length} ${started.length === 1 ? "track" : "tracks"}` +
        (finished.length ? `, ${finished.length} finished (${finished.map((c) => c.title).join(", ")})` : "") + ".",
      ...started.map((c) => `- ${c.title}: ${doneMonths(c.slug).length}/12 proofs`),
      `50 careers. 12 months. Proof every month. https://proofuni.vercel.app`,
    ];
    copyText(lines.join("\n"), "Progress summary copied — share it anywhere.");
  });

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

/** Honors ladder: a title that grows with your proof count. */
const HONORS = [
  { at: 0, name: "New student" },
  { at: 1, name: "First proof" },
  { at: 6, name: "Momentum" },
  { at: 12, name: "Portfolio builder" },
  { at: 24, name: "Proof regular" },
  { at: 48, name: "Proof pro" },
  { at: 96, name: "Dean's list" },
  { at: 192, name: "Proofuni legend" },
];
function honorsLevel(proofs) {
  let current = HONORS[0];
  for (const tier of HONORS) if (proofs >= tier.at) current = tier;
  const next = HONORS.find((tier) => tier.at > proofs) || null;
  return { name: current.name, next };
}
