/* ============================================================
   proofuni · pages/saved.js
   Your proof board (#saved): proof ledger + honors, published
   proof portfolio, backup, certificates, weekly reminder,
   saved tracks, and an empty state.
   ============================================================ */

import { isOpen } from "../core/data.js?v=15";
import { state, getSaved, doneMonths, totalProofs, getProofLinks } from "../core/state.js?v=15";
import { t } from "../core/i18n.js?v=15";
import { $, esc, refreshIcons, copyText } from "../utils/ui.js?v=15";
import { coverHTML } from "./library.js?v=15";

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
  gridTitle.textContent = t(books.length === 1 ? "savedTrack" : "savedTracks");

  const openCount = state.careers.filter(isOpen).length;
  const proofs = totalProofs();
  const possible = openCount * 12;
  const pct = possible ? Math.round((proofs / possible) * 100) : 0;
  const level = honorsLevel(proofs);
  const started = state.careers.filter((c) => doneMonths(c.slug).length > 0);
  const finished = state.careers.filter((c) => doneMonths(c.slug).length === 12);
  const links = getProofLinks();
  const portfolio = state.careers
    .map((career) => ({
      career,
      items: Object.entries(links[career.slug] || {})
        .map(([index, url]) => ({ index: Number(index), url }))
        .filter((item) => career.months?.[item.index])
        .sort((a, b) => a.index - b.index),
    }))
    .filter((group) => group.items.length);

  $("#overallProgress").innerHTML = `
    <div class="drawer-section ledger-card">
      <h3><i data-lucide="badge-check"></i> ${esc(t("ledgerTitle", { proofs, possible, pct }))}</h3>
      <div class="honors-row">
        <span class="honors-badge"><i data-lucide="award"></i> ${esc(level.name)}</span>
        <span class="honors-next">${level.next
          ? esc(t("honorsNext", { n: level.next.at - proofs, name: level.next.name }))
          : esc(t("honorsTop"))}</span>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" style="width:${pct}%"></div>
      </div>
      <p class="next-step">${esc(t("ledgerBody"))}</p>
      <div class="drawer-actions">
        <button class="btn btn-sm btn-outline-ink" id="shareProgress" type="button">
          <i data-lucide="share-2"></i> ${esc(t("copySummary"))}
        </button>
        <button class="btn btn-sm btn-outline-ink" data-reminder="" type="button">
          <i data-lucide="calendar-plus"></i> ${esc(t("reminderBtn"))}
        </button>
      </div>
    </div>

    <div class="drawer-section board-card">
      <h3><i data-lucide="folder-open"></i> ${esc(t("portfolioTitle"))}</h3>
      ${portfolio.length ? portfolio.map(({ career, items }) => `
        <div class="portfolio-group">
          <p class="portfolio-track"><span class="portfolio-dot" style="background:${esc(career.color)}"></span>${esc(career.title)}
            <span class="portfolio-count">${doneMonths(career.slug).length}/12</span></p>
          <ul class="portfolio-list">
            ${items.map(({ index, url }) => `
              <li>
                <a href="${esc(url)}" target="_blank" rel="noopener">
                  <i data-lucide="link-2" aria-hidden="true"></i>
                  <span>${esc(t("portfolioMonth", { n: index + 1, title: career.months[index].title }))}</span>
                </a>
                <span class="proof-link-url">${esc(url.replace(/^https?:\/\//, ""))}</span>
              </li>`).join("")}
          </ul>
        </div>`).join("")
      : `<p class="next-step" style="margin-bottom:0">${esc(t("portfolioEmpty"))}</p>`}
    </div>

    ${finished.length ? `
    <div class="drawer-section board-card">
      <h3><i data-lucide="award"></i> ${esc(t("certificatesTitle"))}</h3>
      <div class="cert-list">
        ${finished.map((career) => `
          <div class="cert-row">
            <span class="portfolio-dot" style="background:${esc(career.color)}"></span>
            <span class="cert-track">${esc(career.title)}</span>
            <button class="btn btn-sm btn-ink" data-cert="${esc(career.slug)}" type="button">
              <i data-lucide="award"></i> ${esc(t("getCertificate"))}
            </button>
          </div>`).join("")}
      </div>
    </div>` : ""}

    <div class="drawer-section board-card">
      <h3><i data-lucide="archive"></i> ${esc(t("backupTitle"))}</h3>
      <p class="next-step">${esc(t("backupBody"))}</p>
      <div class="drawer-actions">
        <button class="btn btn-sm btn-outline-ink" id="exportBackup" type="button">
          <i data-lucide="download"></i> ${esc(t("exportBackup"))}
        </button>
        <button class="btn btn-sm btn-outline-ink" id="importBackup" type="button">
          <i data-lucide="upload"></i> ${esc(t("importBackup"))}
        </button>
        <input id="importBackupFile" type="file" accept="application/json,.json" class="d-none"
          aria-label="${esc(t("importBackup"))}">
      </div>
    </div>`;

  $("#shareProgress").addEventListener("click", () => {
    const lines = [
      t("summaryHead", { level: level.name }),
      t("summaryBody", {
        proofs, tracks: started.length,
        trackWord: t(started.length === 1 ? "trackSingular" : "trackPlural"),
      }) + (finished.length
        ? t("summaryFinished", { n: finished.length, names: finished.map((c) => c.title).join(", ") })
        : "") + ".",
      ...started.flatMap((c) => [
        t("summaryLine", { title: c.title, done: doneMonths(c.slug).length }),
        ...Object.entries(links[c.slug] || {})
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([index, url]) => t("summaryLink", { n: Number(index) + 1, url })),
      ]),
      `50 careers. 12 months. Proof every month. https://proofuni.vercel.app`,
    ];
    copyText(lines.join("\n"), t("summaryCopied"));
  });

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
}

/** Honors ladder: a title that grows with your proof count. */
const HONORS = [
  { at: 0, key: "honors0" },
  { at: 1, key: "honors1" },
  { at: 6, key: "honors6" },
  { at: 12, key: "honors12" },
  { at: 24, key: "honors24" },
  { at: 48, key: "honors48" },
  { at: 96, key: "honors96" },
  { at: 192, key: "honors192" },
];
function honorsLevel(proofs) {
  let current = HONORS[0];
  for (const tier of HONORS) if (proofs >= tier.at) current = tier;
  const next = HONORS.find((tier) => tier.at > proofs) || null;
  return {
    name: t(current.key),
    next: next ? { at: next.at, name: t(next.key) } : null,
  };
}
