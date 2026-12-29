/* ============================================================
   proofuni · pages/library.js
   The track board: hero stats, continue card, search, category
   tabs, sort, and the track grid. Also exports coverHTML() so
   the saved page renders identical cards.
   ============================================================ */

import { CATEGORIES, isOpen, iconFor } from "../core/data.js?v=20";
import { state, getSaved, isSaved, doneMonths, totalProofs, getLastTrack } from "../core/state.js?v=20";
import { $, esc, refreshIcons } from "../utils/ui.js?v=20";
import { createCustomSelect } from "../utils/custom-select.js?v=20";
import { t } from "../core/i18n.js?v=20";

/* ---------- One track card (shared with saved.js) ---------- */
// Every rendered folder gets a UNIQUE gradient id. The same career is
// rendered in both the library grid and the saved grid; duplicate ids
// made saved folders reference the hidden library copy, and browsers
// refuse to paint a gradient that lives in a display:none subtree —
// the front panel vanished and only the back panel showed (round 11).
let coverUid = 0;
export function coverHTML(career, index = 0) {
  const open = isOpen(career);
  const done = doneMonths(career.slug).length;
  const saved = isSaved(career.slug);
  const pct = Math.round((done / 12) * 100);
  const gradId = `fg-${esc(career.slug)}-${++coverUid}`;
  return `
  <div class="book ${open ? "" : "locked"}" style="--i:${Math.min(index, 18)}">
    <button type="button" class="book-cover" style="--folder:${esc(career.color)}" data-slug="${esc(career.slug)}"
       aria-label="${esc(t(open ? "openTrack" : "openTrackSoon", { title: career.title }))}">
      <svg class="folder-shape" viewBox="0 0 200 250" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0.65" y2="1">
            <stop class="folder-grad-a" offset="0"></stop>
            <stop class="folder-grad-b" offset="0.55"></stop>
            <stop class="folder-grad-c" offset="1"></stop>
          </linearGradient>
        </defs>
        <rect class="folder-back" x="62" y="15" width="138" height="235" rx="15"></rect>
        <g class="folder-front-g">
          <path class="folder-front" fill="url(#${gradId})" d="M15 0 H82 Q93 0 98.5 9 L112 24 Q116.5 29 125 29 H185 Q200 29 200 44 V235 Q200 250 185 250 H15 Q0 250 0 235 V15 Q0 0 15 0 Z"></path>
          <path class="folder-edge" d="M15 1.5 H82 Q93 1.5 98.5 10.5 L112 25.5 Q116.5 30.5 125 30.5 H185 Q198.5 30.5 198.5 44"></path>
        </g>
      </svg>
      <span class="folder-tab">${esc(t("trackWord"))} ${String(career.vol).padStart(2, "0")}</span>
      ${done === 12 ? `<span class="complete-stamp">${esc(t("badgeComplete"))}</span>` : ""}
      <span class="folder-body">
        <span class="cover-watermark" aria-hidden="true"><i data-lucide="${esc(iconFor(career))}"></i></span>
        <span class="cover-icon" aria-hidden="true"><i data-lucide="${esc(iconFor(career))}"></i></span>
        <span class="cover-title"><span>${esc(career.title)}</span></span>
        <span class="cover-sub">${esc(t({technology:"catTechnology",finance:"catFinance",business:"catBusiness",creative:"catCreative"}[career.category] || "catAll"))} · ${esc(t("proofs12"))}</span>
        ${open ? `<span class="cover-ticks" aria-hidden="true">${Array.from({ length: 12 }, (_, i) =>
          `<i class="${i < done ? "on" : ""}"></i>`).join("")}</span>` : ""}
        <span class="cover-foot">
          ${!open ? `<span class="locked-badge"><i data-lucide="lock"></i> ${esc(t("badgeSoon"))}</span>`
            : done === 12 ? `<span class="open-badge">${esc(t("badgePortfolio"))}</span>`
            : done > 0 ? `<span class="started-badge">${esc(t("badgeStarted", { done }))}</span>`
            : `<span class="open-badge">${esc(t("badgeOpen"))}</span>`}
        </span>
      </span>
    </button>
    <div class="book-meta">
      ${open
        ? `<div class="book-progress" title="${esc(t("proofsLoggedTitle", { done }))}"><i style="width:${pct}%"></i></div><span class="meta-count">${done}/12</span>`
        : `<span>${esc(t("comingSoon"))}</span>`}
      <button class="save-btn ${saved ? "saved" : ""}" data-save="${esc(career.slug)}"
              aria-label="${esc(t(saved ? "removeTrackAria" : "saveTrackAria", { title: career.title }))}" aria-pressed="${saved}"
              title="${esc(t(saved ? "removeFromBoard" : "saveToBoard"))}">
        <i data-lucide="bookmark"></i>
      </button>
    </div>
  </div>`;
}

/* ---------- Filtering + sorting ---------- */
function filteredCareers() {
  const query = state.query.trim().toLowerCase();
  const list = state.careers.filter((career) => {
    if (state.category !== "all" && career.category !== state.category) return false;
    if (!query) return true;
    const haystack = [career.title, career.category, ...(career.keywords || [])].join(" ").toLowerCase();
    return query.split(/\s+/).every((word) => haystack.includes(word));
  });
  if (state.sort === "az") list.sort((a, b) => a.title.localeCompare(b.title));
  else if (state.sort === "progress")
    list.sort((a, b) => doneMonths(b.slug).length - doneMonths(a.slug).length || a.vol - b.vol);
  else list.sort((a, b) => a.vol - b.vol);
  return list;
}

/* ---------- Renders ---------- */
export function renderLibrary() {
  const list = filteredCareers();
  $("#libraryGrid").innerHTML = list.map((career, i) => coverHTML(career, i)).join("");
  $("#emptyState").classList.toggle("d-none", list.length > 0);
  $("#resultCount").textContent = t("resultCount", { shown: list.length, total: state.careers.length });
  refreshIcons();
}

export function renderTabs() {
  $("#categoryTabs").innerHTML = CATEGORIES.map((cat) => {
    const count = cat.id === "all"
      ? state.careers.length
      : state.careers.filter((c) => c.category === cat.id).length;
    const active = state.category === cat.id;
    return `<button type="button" class="cat-tab ${active ? "active" : ""}" data-cat="${cat.id}"
      aria-pressed="${active}">${esc(t({all:"catAll",technology:"catTechnology",finance:"catFinance",business:"catBusiness",creative:"catCreative"}[cat.id]))}<span class="tab-count">${count}</span></button>`;
  }).join("");
}

let statsAnimated = false;
let statsObserver = null;

function animateStatValues(container) {
  const values = [...container.querySelectorAll("[data-count]")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    values.forEach((el) => { el.textContent = el.dataset.count; });
    statsAnimated = true;
    return;
  }
  const duration = 1250;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.max(0, Math.min(1, (now - start) / duration));
    const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
    values.forEach((el) => {
      el.textContent = Math.round(Number(el.dataset.count) * eased);
    });
    if (t < 1) requestAnimationFrame(tick);
    else statsAnimated = true;
  };
  requestAnimationFrame(tick);
}

export function renderStats() {
  const open = state.careers.filter(isOpen).length;
  const stats = [
    [state.careers.length, t("statTracks")],
    [open, t("statOpen")],
    [open * 12, t("statBriefs")],
    [totalProofs(), t("statYours")],
  ];
  const container = $("#heroStats");
  container.innerHTML = stats.map(([value, label]) => `
    <div class="hero-stat"><b data-count="${value}">${statsAnimated ? value : 0}</b><span>${label}</span></div>`).join("");

  if (statsAnimated) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    animateStatValues(container);
    return;
  }
  statsObserver?.disconnect();
  if (!("IntersectionObserver" in window)) {
    animateStatValues(container);
    return;
  }
  statsObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    statsObserver.disconnect();
    // Let the loading splash clear first so the count-up is actually seen.
    const splash = document.querySelector("#loadingScreen:not(.done)");
    if (splash) setTimeout(() => animateStatValues(container), 650);
    else animateStatValues(container);
  }, { threshold: 0.35 });
  statsObserver.observe(container);
}

/** Saved-count badge on the nav Saved item (header + bottom nav). */
export function renderSavedBadge() {
  const known = new Set(state.careers.map((c) => c.slug));
  const count = getSaved().filter((slug) => !known.size || known.has(slug)).length;
  document.querySelectorAll(".saved-count").forEach((badge) => {
    badge.textContent = count;
    badge.classList.toggle("d-none", count === 0);
  });
}

/* ---------- Continue card: resume your last track ---------- */
export function renderContinue() {
  const mount = $("#continueCard");
  if (!mount) return;
  const last = getLastTrack();
  const career = last && state.careers.find((c) => c.slug === last.slug && isOpen(c));
  if (!career) { mount.classList.add("d-none"); mount.innerHTML = ""; return; }
  const done = doneMonths(career.slug);
  const pct = Math.round((done.length / 12) * 100);
  const nextIndex = career.months.findIndex((_, i) => !done.includes(i));
  mount.innerHTML = `
    <div class="continue-body">
      <span class="kicker">${esc(t("continueKicker"))}</span>
      <h3>${esc(career.title)}</h3>
      <p>${nextIndex === -1
        ? esc(t("continueComplete"))
        : esc(t("nextProof", { n: nextIndex + 1, title: career.months[nextIndex].title }))}</p>
    </div>
    <div class="continue-progress">
      <div class="book-progress" title="${esc(t("proofsLoggedTitle", { done: done.length }))}"><i style="width:${pct}%"></i></div>
      <b>${esc(t("proofsOf", { done: done.length, pct }))}</b>
    </div>
    <button class="btn btn-ink" id="continueBtn" type="button"><i data-lucide="play"></i> ${esc(t("resume"))}</button>`;
  mount.classList.remove("d-none");
  $("#continueBtn").addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("proofuni:open", { detail: career.slug }));
  });
  refreshIcons();
}

/** Open a random open track — for the undecided. */
export function surpriseMe() {
  const open = state.careers.filter(isOpen);
  if (!open.length) return;
  const pick = open[Math.floor(Math.random() * open.length)];
  document.dispatchEvent(new CustomEvent("proofuni:open", { detail: pick.slug }));
}

/* ---------- Controls ---------- */
export function bindLibraryControls() {
  const searchInput = $("#searchInput");
  const searchWrap = searchInput.closest(".search-wrap");
  const syncSearchChrome = () => {
    const hasQuery = searchInput.value.length > 0;
    searchWrap.classList.toggle("has-query", hasQuery);
    $("#searchClear").classList.toggle("d-none", !hasQuery);
  };
  searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    syncSearchChrome();
    renderLibrary();
  });
  $("#searchClear").addEventListener("click", () => {
    searchInput.value = "";
    state.query = "";
    syncSearchChrome();
    renderLibrary();
    searchInput.focus();
  });
  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === "/" && !typing && state.view === "library" &&
        !document.querySelector("#bookDrawer.open, .modal.show")) {
      e.preventDefault();
      $("#searchInput").focus();
    }
  });
  $("#categoryTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    state.category = btn.dataset.cat;
    renderTabs();
    renderLibrary();
  });
  renderSortSelect();
  $("#surpriseBtn")?.addEventListener("click", surpriseMe);
  $("#clearFilters").addEventListener("click", () => {
    state.query = "";
    state.category = "all";
    $("#searchInput").value = "";
    $("#searchInput").closest(".search-wrap").classList.remove("has-query");
    $("#searchClear").classList.add("d-none");
    renderTabs();
    renderLibrary();
  });
}

/** (Re)build the sort dropdown — called again on language change. */
export function renderSortSelect() {
  createCustomSelect($("#sortSelect"), {
    options: [
      { value: "featured", label: t("sortFeatured") },
      { value: "az", label: t("sortAz") },
      { value: "progress", label: t("sortProgress") },
    ],
    value: state.sort,
    ariaLabel: t("sortLabel"),
    icon: "arrow-up-down",
    onChange: (value) => { state.sort = value; renderLibrary(); },
  });
  refreshIcons();
}
