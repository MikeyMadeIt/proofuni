"use strict";
/* proofuni — library, drawer, progress, prompts. localStorage only. */
const LS = {
  saved: "proofuni_saved",
  progress: "proofuni_progress",
  banner: "proofuni_banner_dismissed",
};
const CATEGORIES = [
  { id: "all", label: "All volumes" },
  { id: "technology", label: "Technology" },
  { id: "finance", label: "Finance" },
  { id: "business", label: "Business" },
  { id: "creative", label: "Creative" },
];
const state = { careers: [], query: "", category: "all", sort: "featured", savedOnly: false };
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function loadJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; }
  catch { return fallback; }
}
function saveJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
const getSaved = () => loadJSON(LS.saved, []);
const getProgress = () => loadJSON(LS.progress, {});
const doneMonths = (slug) => getProgress()[slug] || [];
const isOpen = (c) => c.status === "open" && Array.isArray(c.months) && c.months.length === 12;

function toast(message) {
  const el = document.createElement("div");
  el.className = "toast align-items-center";
  el.setAttribute("role", "status");
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(message)}</div>
    <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  $("#toastContainer").appendChild(el);
  if (!window.bootstrap) { setTimeout(() => el.remove(), 3200); return; }
  const t = new bootstrap.Toast(el, { delay: 3200 });
  el.addEventListener("hidden.bs.toast", () => el.remove());
  t.show();
}
function refreshIcons() { if (window.lucide) lucide.createIcons(); }

function tutorPrompt(career, month, index) {
  return [
    `You are my tutor for Month ${index + 1} of 12 on my path to becoming ${/^[AEIOU]/.test(career.title) ? "an" : "a"} ${career.title} (proofuni).`,
    `This month's focus: ${month.title}.`,
    `I'm studying: ${month.study}`,
    `My practical task: ${month.task}`,
    `I'm done when: ${month.doneWhen}`,
    `The proof I must publish: ${month.output}`,
    ``,
    `Teach me step by step in small lessons. Quiz me before giving answers, give me one exercise at a time,`,
    `and when I share my work, review it honestly against the "done when" criteria and tell me exactly what to fix.`,
  ].join("\n");
}

async function copyText(text, message) {
  try { await navigator.clipboard.writeText(text); toast(message); }
  catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); ta.remove(); toast(message);
  }
}

/* ---------- library ---------- */
function filteredCareers() {
  const q = state.query.trim().toLowerCase();
  const saved = getSaved();
  let list = state.careers.filter((c) => {
    if (state.category !== "all" && c.category !== state.category) return false;
    if (state.savedOnly && !saved.includes(c.slug)) return false;
    if (!q) return true;
    const hay = [c.title, c.category, ...(c.keywords || [])].join(" ").toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
  if (state.sort === "az") list.sort((a, b) => a.title.localeCompare(b.title));
  else if (state.sort === "progress")
    list.sort((a, b) => doneMonths(b.slug).length - doneMonths(a.slug).length || a.vol - b.vol);
  else list.sort((a, b) => a.vol - b.vol);
  return list;
}

function coverHTML(c) {
  const done = doneMonths(c.slug).length;
  const saved = getSaved().includes(c.slug);
  const pct = Math.round((done / 12) * 100);
  return `
  <div class="book ${isOpen(c) ? "" : "locked"}" role="button" tabindex="0" data-slug="${esc(c.slug)}"
       aria-label="${esc(c.title)}${isOpen(c) ? "" : " (coming soon)"}">
    <div class="book-cover" style="background:linear-gradient(155deg, ${esc(c.color)}, ${esc(c.color2 || c.color)})">
      <div class="cover-vol">VOL. ${String(c.vol).padStart(2, "0")}</div>
      <div class="cover-rule"></div>
      <i data-lucide="${esc(c.icon)}" class="cover-icon"></i>
      <div class="cover-title">${esc(c.title)}</div>
      <div class="cover-cat">${esc(c.categoryLabel || c.category)}</div>
      <div class="cover-foot">
        <span>12 months</span>
        ${isOpen(c) ? `<span class="open-badge">Open</span>`
                    : `<span class="locked-badge"><i data-lucide="lock"></i> Soon</span>`}
      </div>
    </div>
    <div class="book-meta">
      ${isOpen(c)
        ? `<div class="book-progress" title="${done} of 12 months done"><i style="width:${pct}%"></i></div><span>${done}/12</span>`
        : `<span>Coming soon</span>`}
      <button class="save-btn ${saved ? "saved" : ""}" data-save="${esc(c.slug)}"
              aria-label="${saved ? "Remove" : "Save"} ${esc(c.title)}" aria-pressed="${saved}">
        <i data-lucide="bookmark"></i>
      </button>
    </div>
  </div>`;
}

function renderLibrary() {
  const list = filteredCareers();
  $("#libraryGrid").innerHTML = list.map(coverHTML).join("");
  $("#emptyState").classList.toggle("d-none", list.length > 0);
  $("#resultCount").textContent = `${list.length} of ${state.careers.length} volumes`;
  $("#savedCount").textContent = getSaved().length;
  refreshIcons();
}

function renderTabs() {
  $("#categoryTabs").innerHTML = CATEGORIES.map((cat) => {
    const n = cat.id === "all" ? state.careers.length
      : state.careers.filter((c) => c.category === cat.id).length;
    return `<button class="cat-tab ${state.category === cat.id ? "active" : ""}" data-cat="${cat.id}"
      role="tab" aria-selected="${state.category === cat.id}">${cat.label} · ${n}</button>`;
  }).join("");
}

function renderStats() {
  const open = state.careers.filter(isOpen).length;
  const proofs = Object.values(getProgress()).reduce((a, m) => a + m.length, 0);
  $("#heroStats").innerHTML = `
    <div class="hero-stat"><b>${state.careers.length}</b><span>Career books</span></div>
    <div class="hero-stat"><b>${open}</b><span>Volumes open</span></div>
    <div class="hero-stat"><b>${open * 12}</b><span>Tutor prompts</span></div>
    <div class="hero-stat"><b>${proofs}</b><span>Your proofs</span></div>`;
}

/* ---------- drawer ---------- */
let currentSlug = null;
function openBook(slug, pushHash = true) {
  const c = state.careers.find((x) => x.slug === slug);
  if (!c) return;
  currentSlug = slug;
  if (pushHash && location.hash !== "#" + slug) history.pushState(null, "", "#" + slug);
  const saved = getSaved().includes(slug);
  let body;
  if (!isOpen(c)) {
    body = `
      <p class="drawer-kicker">Vol. ${String(c.vol).padStart(2, "0")} · ${esc(c.categoryLabel || c.category)}</p>
      <h2 class="drawer-title">${esc(c.title)}</h2>
      <div class="locked-note">
        <i data-lucide="lock"></i>
        <h3>This volume is still being written</h3>
        <p>Save it to your shelf and check back — new volumes unlock as they are finished.</p>
        <button class="btn ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(c.slug)}">
          <i data-lucide="bookmark"></i> ${saved ? "Saved to your shelf" : "Save to my shelf"}
        </button>
      </div>`;
  } else {
    const done = doneMonths(slug);
    const pct = Math.round((done.length / 12) * 100);
    const nextIdx = c.months.findIndex((_, i) => !done.includes(i));
    body = `
      <p class="drawer-kicker">Vol. ${String(c.vol).padStart(2, "0")} · ${esc(c.categoryLabel || c.category)} · 12 months</p>
      <h2 class="drawer-title">${esc(c.title)}</h2>
      <p class="drawer-goal">${esc(c.goal)}</p>
      <div class="drawer-card">
        <h3><i data-lucide="book-open"></i> Primary free resource</h3>
        <a href="${esc(c.resource.url)}" target="_blank" rel="noopener">${esc(c.resource.title)}</a>
        <span class="text-muted"> — ${esc(c.resource.note || "Free")}</span>
        ${c.repo ? `<div class="mt-2"><i data-lucide="github"></i>
          <a href="${esc(c.repo.url)}" target="_blank" rel="noopener">${esc(c.repo.title)}</a>
          <span class="text-muted"> — reference repo / community</span></div>` : ""}
      </div>
      <div class="drawer-card">
        <h3>Your progress — ${done.length}/12 proofs</h3>
        <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar" style="width:${pct}%"></div>
        </div>
        <p class="next-step">${nextIdx === -1
          ? "<strong>Volume complete.</strong> Twelve proofs published — that is a portfolio."
          : `<strong>Next step:</strong> Month ${nextIdx + 1} — ${esc(c.months[nextIdx].title)}`}</p>
        <button class="btn btn-sm ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(c.slug)}">
          <i data-lucide="bookmark"></i> ${saved ? "Saved" : "Save book"}
        </button>
      </div>
      <div class="accordion month-acc" id="monthAccordion">
        ${c.months.map((m, i) => monthHTML(c, m, i, done.includes(i), i === nextIdx)).join("")}
      </div>`;
  }
  $("#drawerContent").innerHTML = body;
  $("#bookDrawer").classList.add("open");
  $("#bookDrawer").setAttribute("aria-hidden", "false");
  $("#drawerBackdrop").classList.remove("d-none");
  document.body.style.overflow = "hidden";
  $("#bookDrawer").scrollTop = 0;
  refreshIcons();
}

function monthHTML(c, m, i, done, isNext) {
  const prompt = encodeURIComponent(tutorPrompt(c, m, i));
  return `
  <div class="accordion-item ${done ? "month-done" : ""}">
    <h3 class="accordion-header">
      <button class="accordion-button ${isNext ? "" : "collapsed"}" type="button"
        data-bs-toggle="collapse" data-bs-target="#month-${i}" aria-expanded="${isNext}">
        <span class="month-num">MONTH ${String(i + 1).padStart(2, "0")}</span>
        <span class="month-title">${esc(m.title)}</span>
        ${done ? `<i data-lucide="check-circle-2" class="month-check"></i>` : ""}
      </button>
    </h3>
    <div id="month-${i}" class="accordion-collapse collapse ${isNext ? "show" : ""}" data-bs-parent="#monthAccordion">
      <div class="accordion-body">
        <div class="month-field"><b>Study</b>${esc(m.study)}</div>
        <div class="month-field"><b>Practical task</b>${esc(m.task)}</div>
        <div class="month-field"><b>Done when</b>${esc(m.doneWhen)}</div>
        <div class="month-field"><b>Proof to publish</b>${esc(m.output)}</div>
        <div class="month-actions">
          <button class="btn btn-ink btn-sm" data-copy-prompt="${i}"><i data-lucide="copy"></i> Copy tutor prompt</button>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://chatgpt.com/?q=${prompt}">Open ChatGPT</a>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://claude.ai/new?q=${prompt}">Open Claude</a>
          <button class="btn btn-sm ${done ? "btn-outline-ink" : "btn-ink"}" data-toggle-month="${i}">
            ${done ? "Undo complete" : "Mark complete"}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

function closeBook(pushHash = true) {
  currentSlug = null;
  $("#bookDrawer").classList.remove("open");
  $("#bookDrawer").setAttribute("aria-hidden", "true");
  $("#drawerBackdrop").classList.add("d-none");
  document.body.style.overflow = "";
  if (pushHash && location.hash) history.pushState(null, "", location.pathname + location.search);
}

function toggleSaved(slug) {
  const saved = getSaved();
  const i = saved.indexOf(slug);
  const removed = i >= 0;
  if (removed) saved.splice(i, 1); else saved.push(slug);
  saveJSON(LS.saved, saved);
  toast(removed ? "Removed from your shelf." : "Saved to your shelf.");
  renderLibrary(); renderStats();
  if (currentSlug === slug) openBook(slug, false);
}

function toggleMonth(index) {
  const progress = getProgress();
  const done = progress[currentSlug] || [];
  const i = done.indexOf(index);
  const removed = i >= 0;
  if (removed) done.splice(i, 1);
  else { done.push(index); done.sort((a, b) => a - b); }
  progress[currentSlug] = done;
  saveJSON(LS.progress, progress);
  toast(removed ? `Month ${index + 1} marked not complete.` : `Proof logged. Month ${index + 1} complete.`);
  renderLibrary(); renderStats();
  openBook(currentSlug, false);
}

/* ---------- events ---------- */
function bindEvents() {
  $("#searchInput").addEventListener("input", (e) => { state.query = e.target.value; renderLibrary(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault(); $("#searchInput").focus();
    }
    if (e.key === "Escape" && currentSlug) closeBook();
  });
  $("#categoryTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]"); if (!btn) return;
    state.category = btn.dataset.cat; renderTabs(); renderLibrary();
  });
  $("#sortSelect").addEventListener("change", (e) => { state.sort = e.target.value; renderLibrary(); });
  $("#savedToggle").addEventListener("click", (e) => {
    state.savedOnly = !state.savedOnly;
    e.currentTarget.setAttribute("aria-pressed", String(state.savedOnly));
    renderLibrary();
  });
  $("#clearFilters").addEventListener("click", () => {
    state.query = ""; state.category = "all"; state.savedOnly = false;
    $("#searchInput").value = ""; $("#savedToggle").setAttribute("aria-pressed", "false");
    renderTabs(); renderLibrary();
  });
  $("#libraryGrid").addEventListener("click", (e) => {
    const save = e.target.closest("[data-save]");
    if (save) { e.stopPropagation(); toggleSaved(save.dataset.save); return; }
    const book = e.target.closest("[data-slug]");
    if (book) openBook(book.dataset.slug);
  });
  $("#libraryGrid").addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-slug]")) {
      e.preventDefault(); openBook(e.target.dataset.slug);
    }
  });
  $("#drawerContent").addEventListener("click", (e) => {
    const save = e.target.closest("[data-drawer-save]");
    if (save) { toggleSaved(save.dataset.drawerSave); return; }
    const copy = e.target.closest("[data-copy-prompt]");
    if (copy) {
      const c = state.careers.find((x) => x.slug === currentSlug);
      const i = Number(copy.dataset.copyPrompt);
      copyText(tutorPrompt(c, c.months[i], i), "Tutor prompt copied. Paste it into ChatGPT or Claude.");
      return;
    }
    const toggle = e.target.closest("[data-toggle-month]");
    if (toggle) toggleMonth(Number(toggle.dataset.toggleMonth));
  });
  $("#drawerClose").addEventListener("click", () => closeBook());
  $("#drawerBackdrop").addEventListener("click", () => closeBook());
  $("#brandHome").addEventListener("click", (e) => { e.preventDefault(); closeBook(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  window.addEventListener("hashchange", () => {
    const slug = location.hash.replace("#", "");
    if (slug && state.careers.some((c) => c.slug === slug)) openBook(slug, false);
    else if (!slug && currentSlug) closeBook(false);
  });
  if (!localStorage.getItem(LS.banner)) $("#followBanner").classList.remove("d-none");
  $("#bannerClose").addEventListener("click", () => {
    localStorage.setItem(LS.banner, "1");
    $("#followBanner").classList.add("d-none");
  });
}

async function init() {
  bindEvents();
  try {
    const res = await fetch("assets/data/careers.json");
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    state.careers = data.careers || data;
  } catch (err) {
    $("#libraryGrid").innerHTML = `<p class="text-danger">Could not load the library data. Please refresh.</p>`;
    console.error(err);
    return;
  }
  renderTabs(); renderLibrary(); renderStats(); refreshIcons();
  if (window.ProofuniStudentId) ProofuniStudentId.init(state.careers);
  const slug = location.hash.replace("#", "");
  if (slug && state.careers.some((c) => c.slug === slug)) openBook(slug, false);
}
document.addEventListener("DOMContentLoaded", init);
