/* ============================================================
   proofuni · pages/library.js
   The library view: hero stats, search, category tabs, sort,
   and the book grid. Also exports coverHTML() so the saved
   page renders identical covers.
   ============================================================ */

import { CATEGORIES, isOpen } from "../core/data.js?v=4";
import { state, getSaved, isSaved, doneMonths, totalProofs } from "../core/state.js?v=4";
import { $, esc, refreshIcons } from "../utils/ui.js?v=4";
import { createCustomSelect } from "../utils/custom-select.js?v=4";
import { animalSVG } from "../components/animals.js?v=4";

/* ---------- One book cover (shared with saved.js) ---------- */
export function coverHTML(career) {
  const open = isOpen(career);
  const done = doneMonths(career.slug).length;
  const saved = isSaved(career.slug);
  const pct = Math.round((done / 12) * 100);
  return `
  <div class="book ${open ? "" : "locked"}" role="button" tabindex="0" data-slug="${esc(career.slug)}"
       aria-label="${esc(career.title)}${open ? "" : " (coming soon)"}">
    <div class="book-cover" style="background:${esc(career.color)}">
      <span class="cover-frame" aria-hidden="true"></span>
      <div class="cover-vol">VOL. ${String(career.vol).padStart(2, "0")}</div>
      ${animalSVG(career.category)}
      <div class="cover-title">${esc(career.title)}</div>
      <div class="cover-cat">${esc(career.categoryLabel || career.category)}</div>
      <div class="cover-foot">
        <span>12 months</span>
        ${open ? `<span class="open-badge">Open</span>`
               : `<span class="locked-badge"><i data-lucide="lock"></i> Soon</span>`}
      </div>
    </div>
    <div class="book-meta">
      ${open
        ? `<div class="book-progress" title="${done} of 12 months done"><i style="width:${pct}%"></i></div><span class="meta-count">${done}/12</span>`
        : `<span>Coming soon</span>`}
      <button class="save-btn ${saved ? "saved" : ""}" data-save="${esc(career.slug)}"
              aria-label="${saved ? "Remove" : "Save"} ${esc(career.title)}" aria-pressed="${saved}"
              title="${saved ? "Remove from your shelf" : "Save to your shelf"}">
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
  $("#libraryGrid").innerHTML = list.map(coverHTML).join("");
  $("#emptyState").classList.toggle("d-none", list.length > 0);
  $("#resultCount").textContent = `${list.length} of ${state.careers.length} volumes`;
  refreshIcons();
}

export function renderTabs() {
  $("#categoryTabs").innerHTML = CATEGORIES.map((cat) => {
    const count = cat.id === "all"
      ? state.careers.length
      : state.careers.filter((c) => c.category === cat.id).length;
    const active = state.category === cat.id;
    return `<button class="cat-tab ${active ? "active" : ""}" data-cat="${cat.id}"
      role="tab" aria-selected="${active}">${cat.label}<span class="tab-count">${count}</span></button>`;
  }).join("");
}

export function renderStats() {
  const open = state.careers.filter(isOpen).length;
  $("#heroStats").innerHTML = `
    <div class="hero-stat"><b>${state.careers.length}</b><span>Career books</span></div>
    <div class="hero-stat"><b>${open}</b><span>Volumes open</span></div>
    <div class="hero-stat"><b>${open * 12}</b><span>Tutor prompts</span></div>
    <div class="hero-stat"><b>${totalProofs()}</b><span>Your proofs</span></div>`;
}

/** Bookmark badge in the header. */
export function renderSavedBadge() {
  const count = getSaved().length;
  const badge = $("#savedCount");
  badge.textContent = count;
  badge.classList.toggle("d-none", count === 0);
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
    if (e.key === "/" && !typing && state.view === "library") {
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
  createCustomSelect($("#sortSelect"), {
    options: [
      { value: "featured", label: "Featured" },
      { value: "az", label: "A–Z" },
      { value: "progress", label: "My progress" },
    ],
    value: state.sort,
    ariaLabel: "Sort careers",
    icon: "arrow-up-down",
    onChange: (value) => { state.sort = value; renderLibrary(); },
  });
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
