/* ============================================================
   proofuni · pages/library.js
   The track board: hero stats, continue card, search, category
   tabs, sort, and the track grid. Also exports coverHTML() so
   the saved page renders identical cards.
   ============================================================ */

import { CATEGORIES, isOpen, iconFor } from "../core/data.js?v=31";
import { state, getSaved, isSaved, doneMonths, totalProofs, getLastTrack } from "../core/state.js?v=31";
import { $, esc, refreshIcons, initCoverEntrance, animateBars } from "../utils/ui.js?v=31";
import { createCustomSelect } from "../utils/custom-select.js?v=31";
import { t } from "../core/i18n.js?v=31";
import { coverStyle, constellationSVG, barcodeHTML } from "../components/covers.js?v=31";

/* ---------- One track card (shared with saved.js) ---------- */
// Evidence-constellation cover: dossier header, unique 12-node map
// (lit per logged proof), seal icon, title, receipt stub. The save
// button is a sibling pinned over the top-right corner — never
// nested inside the cover button.
export function coverHTML(career, index = 0, instant = false) {
  const open = isOpen(career);
  const done = doneMonths(career.slug);
  const saved = isSaved(career.slug);
  const vol = String(career.vol).padStart(2, "0");
  const category = t({technology:"catTechnology",finance:"catFinance",business:"catBusiness",creative:"catCreative"}[career.category] || "catAll");
  return `
  <div class="book ${open ? "" : "locked"}${instant ? " in" : ""}" style="--i:${Math.min(index, 5)}">
    <div class="cover-wrap" style="${coverStyle(career)}">
    <button type="button" class="book-cover" data-slug="${esc(career.slug)}"
       aria-label="${esc(t(open ? "openTrack" : "openTrackSoon", { title: career.title }))}">
      <span class="ev-crop tl"></span><span class="ev-crop tr"></span><span class="ev-crop bl"></span><span class="ev-crop br"></span>
      <span class="ev-ghost" aria-hidden="true">${vol}</span>
      <span class="ev-toprow"><span class="ev-dot"></span><span class="ev-headword">${esc(t("evidenceFile").split(" ")[0])}<span class="ev-fileword"> ${esc(t("evidenceFile").split(" ").slice(1).join(" "))}</span></span><span class="ev-fileno">No. ${vol}/50</span></span>
      <span class="ev-stage">${constellationSVG(career, done)}
        <span class="ev-seal" aria-hidden="true"><i data-lucide="${esc(iconFor(career))}"></i></span>
      </span>
      ${done.length === 12 ? `<span class="ev-stamp">${esc(t("badgeComplete"))}</span>` : ""}
      <span class="ev-kicker">${esc(category)} · ${esc(t("proofTrack"))}</span>
      <span class="ev-title"><span>${esc(career.title)}</span></span>
      <span class="ev-stub">${barcodeHTML(career.slug)}<span class="ev-brand">proofuni</span><span class="ev-lit">${esc(open ? t("litCount", { done: done.length }) : t("badgeSoon"))}</span></span>
    </button>
    <button class="cover-save ${saved ? "saved" : ""}" data-save="${esc(career.slug)}"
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
  const grid = $("#libraryGrid");
  // Re-renders (search/filter/sort/language) show covers instantly —
  // the entrance stagger is a first-load moment, not a tax on
  // every interaction.
  const instant = grid.dataset.rendered === "1";
  grid.innerHTML = list.map((career, i) => coverHTML(career, i, instant)).join("");
  grid.dataset.rendered = "1";
  $("#emptyState").classList.toggle("d-none", list.length > 0);
  $("#resultCount").textContent = t("resultCount", { shown: list.length, total: state.careers.length });
  refreshIcons();
  if (!instant) initCoverEntrance(grid);
}

/** Update only the save buttons for one slug, in place. No grid
    re-render, no scroll jump, no re-animation of other covers. */
export function syncSaveButtons(slug) {
  const saved = isSaved(slug);
  const career = state.careers.find((c) => c.slug === slug);
  const title = career ? career.title : slug;
  document.querySelectorAll(`[data-save="${CSS.escape(slug)}"]`).forEach((btn) => {
    btn.classList.toggle("saved", saved);
    btn.setAttribute("aria-pressed", String(saved));
    btn.setAttribute("aria-label", t(saved ? "removeTrackAria" : "saveTrackAria", { title }));
    btn.title = t(saved ? "removeFromBoard" : "saveToBoard");
  });
}

/** Replace one cover node (progress lit nodes / stamp) in each grid,
    preserving its revealed state. Other covers untouched. */
export function syncCover(slug) {
  const career = state.careers.find((c) => c.slug === slug);
  if (!career) return;
  document.querySelectorAll(`.book-cover[data-slug="${CSS.escape(slug)}"]`).forEach((cover) => {
    const old = cover.closest(".book");
    if (!old) return;
    const tpl = document.createElement("template");
    tpl.innerHTML = coverHTML(career, 0, true).trim();
    const fresh = tpl.content.firstElementChild;
    fresh.style.setProperty("--i", old.style.getPropertyValue("--i") || "0");
    // Transplant already-rendered Lucide SVGs so no global icon rescan.
    fresh.querySelectorAll("i[data-lucide]").forEach((icon) => {
      const svg = old.querySelector(`svg[data-lucide="${icon.dataset.lucide}"]`);
      if (svg) icon.replaceWith(svg.cloneNode(true));
    });
    old.replaceWith(fresh);
    if (fresh.querySelector("i[data-lucide]")) refreshIcons();
  });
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
    [12, t("statOpen")],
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
      <div class="book-progress" title="${esc(t("proofsLoggedTitle", { done: done.length }))}"><i data-fill="${pct}" data-bar-key="continue-${esc(career.slug)}-${pct}" style="width:${pct}%"></i></div>
      <b>${esc(t("proofsOf", { done: done.length, pct }))}</b>
    </div>
    <button class="btn btn-ink" id="continueBtn" type="button"><i data-lucide="play"></i> ${esc(t("resume"))}</button>`;
  mount.classList.remove("d-none");
  animateBars(mount);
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
  let searchTimer = null;
  searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    syncSearchChrome();
    // Debounce: rebuilding 50 constellation covers per keystroke
    // is the jank; one render after a short pause is smooth.
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderLibrary, 140);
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

/** Shimmer skeleton covers while careers.json is in flight. */
export function renderSkeleton() {
  const grid = $("#libraryGrid");
  if (grid && !grid.children.length) {
    grid.innerHTML = Array.from({ length: 10 }, () =>
      `<div class="skeleton-cover" aria-hidden="true"><i></i><i></i><i></i></div>`).join("");
  }
}
