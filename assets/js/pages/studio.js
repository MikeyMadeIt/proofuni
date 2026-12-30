/* ============================================================
   proofuni · pages/studio.js
   Your studio, split into sub-pages so nothing crowds:
     #studio            Overview — ledger, honors, quick stats
     #studio/proofs     Published proofs (portfolio + edit/remove)
     #studio/completed  Completed tracks — certificate grid
     #studio/settings   Backup, reminder, language, theme, pace,
                        Student ID, reset data
   Placement: desktop gets a left sidebar inside the studio;
   mobile gets horizontal scrollable chips under the title.
   (Bottom nav / header links stay the top-level navigation.)
   ============================================================ */

import { isOpen } from "../core/data.js?v=32";
import { state, doneMonths, totalProofs, getProofLinks, setProofLink,
         removeProofLink, normalizeProofUrl, emitChange,
         getPace, setPace } from "../core/state.js?v=32";
import { t, getLang } from "../core/i18n.js?v=32";
import { $, esc, refreshIcons, copyText, toast, animateCounts, animateBars } from "../utils/ui.js?v=32";
import { drawCertificate, studentName } from "../components/extras.js?v=32";
import { currentTheme, setTheme } from "../components/theme.js?v=32";

export const STUDIO_PAGES = ["overview", "proofs", "completed", "settings"];
const PAGE_META = {
  overview:  { href: "#studio",           icon: "layout-dashboard", key: "studioOverview", shortKey: "studioOverviewShort" },
  proofs:    { href: "#studio/proofs",    icon: "link-2",           key: "studioProofs", shortKey: "studioProofsShort" },
  completed: { href: "#studio/completed", icon: "award",            key: "studioCompleted", shortKey: "studioCompletedShort" },
  settings:  { href: "#studio/settings",  icon: "settings",         key: "studioSettings", shortKey: "studioSettingsShort" },
};

/* Inline proof-link edit form state: { slug, index } | null */
let editingLink = null;

function studioData() {
  const openCount = state.careers.filter(isOpen).length;
  const proofs = totalProofs();
  const possible = openCount * 12;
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
  const linkCount = portfolio.reduce((sum, g) => sum + g.items.length, 0);
  return { openCount, proofs, possible, started, finished, links, portfolio, linkCount,
           pct: possible ? Math.round((proofs / possible) * 100) : 0,
           level: honorsLevel(proofs) };
}

export function renderStudio() {
  const page = STUDIO_PAGES.includes(state.studioPage) ? state.studioPage : "overview";
  const d = studioData();
  const counts = { proofs: d.linkCount, completed: d.finished.length };

  const navLink = (key, cls) => {
    const meta = PAGE_META[key];
    const active = key === page;
    const label = cls === "studio-chip" ? t(meta.shortKey) : t(meta.key);
    return `<a class="${cls}${active ? " active" : ""}" href="${meta.href}"
      ${active ? 'aria-current="page"' : ""}>
      <i data-lucide="${meta.icon}"></i><span>${esc(label)}</span>
      ${counts[key] ? `<span class="studio-nav-count">${counts[key]}</span>` : ""}
    </a>`;
  };

  const body = page === "proofs" ? proofsPage(d)
    : page === "completed" ? completedPage(d)
    : page === "settings" ? settingsPage(d)
    : overviewPage(d);

  $("#studioContent").innerHTML = `
    <div class="studio-layout">
      <nav class="studio-chips" aria-label="${esc(t("studioNavLabel"))}">
        ${STUDIO_PAGES.map((key) => navLink(key, "studio-chip")).join("")}
      </nav>
      <aside class="studio-sidebar">
        <nav class="studio-side-nav" aria-label="${esc(t("studioNavLabel"))}">
          ${STUDIO_PAGES.map((key) => navLink(key, "studio-side-link")).join("")}
        </nav>
      </aside>
      <div class="studio-main">${body}</div>
    </div>`;

  bindStudioPage(page, d);
  refreshIcons();
  animateCounts($("#studioContent"));
  animateBars($("#studioContent"));
  // Keep the active chip in view on the mobile chip rail.
  const chips = $(".studio-chips");
  const activeChip = chips?.querySelector(".studio-chip.active");
  if (chips && activeChip) {
    chips.scrollLeft = Math.max(0,
      activeChip.offsetLeft - (chips.clientWidth - activeChip.offsetWidth) / 2);
  }
  if (page === "completed") drawCertPreviews();
}


const FEEDBACK_LINKS = [
  ["bug", "feedbackBug", "https://github.com/MikeyMadeIt/proofuni/issues/new?template=bug_report.yml"],
  ["lightbulb", "feedbackSuggest", "https://github.com/MikeyMadeIt/proofuni/issues/new?template=feature_request.yml"],
  ["messages-square", "feedbackDiscuss", "https://github.com/MikeyMadeIt/proofuni/discussions"],
  ["star", "feedbackStar", "https://github.com/MikeyMadeIt/proofuni"],
];
export function feedbackHTML() {
  return `<div class="drawer-section board-card feedback-card">
    <h3><i data-lucide="message-square-heart"></i> ${esc(t("feedbackTitle"))}</h3>
    <p class="next-step">${esc(t("feedbackBody"))}</p>
    <div class="feedback-actions">
      ${FEEDBACK_LINKS.map(([icon, key, href]) => `<a class="btn btn-sm btn-outline-ink" href="${href}" target="_blank" rel="noopener"><i data-lucide="${icon}"></i> ${esc(t(key))}</a>`).join("")}
    </div>
  </div>`;
}

/* ---------- Overview ---------- */
function overviewPage(d) {
  const { proofs, possible, pct, level, started, finished, linkCount } = d;
  const stat = (value, label) => `
    <div class="studio-stat"><strong data-count="${value}" data-count-key="studio-${esc(label)}-${value}">${value}</strong><span>${esc(label)}</span></div>`;
  const jump = (key, bodyText, count) => `
    <a class="studio-jump" href="${PAGE_META[key].href}">
      <span class="studio-jump-icon"><i data-lucide="${PAGE_META[key].icon}"></i></span>
      <span class="studio-jump-text"><strong>${esc(t(PAGE_META[key].key))}${count ? ` · ${count}` : ""}</strong>
      <span>${esc(bodyText)}</span></span>
      <i data-lucide="chevron-right" class="studio-jump-arrow"></i>
    </a>`;
  return `
    <div class="drawer-section ledger-card">
      <h3><i data-lucide="badge-check"></i> ${esc(t("ledgerTitle", { proofs, possible, pct }))}</h3>
      <div class="honors-row">
        <span class="honors-badge"><i data-lucide="award"></i> ${esc(level.name)}</span>
        <span class="honors-next">${level.next
          ? esc(t("honorsNext", { n: level.next.at - proofs, name: level.next.name }))
          : esc(t("honorsTop"))}</span>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" data-fill="${pct}" data-bar-key="ledger-${pct}" style="width:${pct}%"></div>
      </div>
      <p class="next-step">${esc(t("ledgerBody"))}</p>
      <div class="studio-stats">
        ${stat(proofs, t("statYours"))}
        ${stat(started.length, t("statStarted"))}
        ${stat(finished.length, t("statCompleted"))}
        ${stat(linkCount, t("statPublished"))}
      </div>
      <div class="drawer-actions">
        <button class="btn btn-sm btn-outline-ink" id="shareProgress" type="button">
          <i data-lucide="share-2"></i> ${esc(t("copySummary"))}
        </button>
      </div>
    </div>
    <div class="studio-jumps">
      ${jump("proofs", t("studioProofsSub"), linkCount)}
      ${jump("completed", t("studioCompletedSub"), finished.length)}
      ${jump("settings", t("studioSettingsSub"), 0)}
    </div>
    ${feedbackHTML()}`;
}

/* ---------- Published proofs ---------- */
function proofsPage(d) {
  if (!d.portfolio.length) {
    return `
      <div class="drawer-section board-card studio-empty">
        <span class="empty-icon"><i data-lucide="link-2"></i></span>
        <h3>${esc(t("portfolioTitle"))}</h3>
        <p class="next-step">${esc(t("portfolioEmpty"))}</p>
        <a class="btn btn-ink btn-sm" href="#">${esc(t("browseTracks"))}</a>
      </div>`;
  }
  return `
    <div class="proofs-head">
      <h2><i data-lucide="folder-open"></i> ${esc(t("portfolioTitle"))}</h2>
      <p>${esc(t("studioProofsSub"))}</p>
    </div>
    <div class="proofs-groups">
      ${d.portfolio.map(({ career, items }) => `
        <div class="portfolio-group">
          <p class="portfolio-track"><span class="portfolio-dot" style="background:${esc(career.color)}"></span>${esc(career.title)}
            <span class="portfolio-count">${doneMonths(career.slug).length}/12</span></p>
          <ul class="portfolio-list studio-proof-list">
            ${items.map(({ index, url }) => proofRow(career, index, url)).join("")}
          </ul>
        </div>`).join("")}
    </div>
    <div class="proofs-next">
      <span class="proofs-next-icon" aria-hidden="true"><i data-lucide="rocket"></i></span>
      <div class="proofs-next-text">
        <strong>${esc(t("proofsNextTitle"))}</strong>
        <span>${esc(t("proofsNextBody"))}</span>
      </div>
      <a class="btn btn-ink btn-sm" href="#">${esc(t("browseTracks"))}</a>
    </div>`;
}

function proofRow(career, index, url) {
  const editing = editingLink?.slug === career.slug && editingLink?.index === index;
  if (editing) {
    return `<li class="studio-proof-edit">
      <form class="proof-link-form studio-link-form" data-studio-link-form novalidate>
        <label class="form-label" for="studioLinkInput">${esc(t("portfolioMonth", { n: index + 1, title: career.months[index].title }))}</label>
        <input id="studioLinkInput" class="form-control" type="url" inputmode="url"
          placeholder="${esc(t("proofLinkPlaceholder"))}" value="${esc(url)}" autocomplete="off"
          aria-describedby="studioLinkError" aria-invalid="false">
        <p class="proof-link-error d-none" id="studioLinkError" role="alert">${esc(t("proofLinkInvalid"))}</p>
        <div class="proof-link-actions">
          <button class="btn btn-ink btn-sm" type="submit"><i data-lucide="check"></i> ${esc(t("saveLink"))}</button>
          <button class="btn btn-outline-ink btn-sm" type="button" data-studio-link-cancel>${esc(t("cancel"))}</button>
        </div>
      </form>
    </li>`;
  }
  let host = url, path = "";
  try {
    const u = new URL(url);
    host = u.hostname.replace(/^www\./, "");
    path = (u.pathname === "/" ? "" : u.pathname) + u.search;
    if (path.length > 42) path = path.slice(0, 42) + "…";
  } catch { /* stored links are normalized; fall back to raw */ }
  const initial = (host.replace(/[^a-z0-9]/gi, "")[0] || "?").toUpperCase();
  return `<li class="studio-proof-row">
    <span class="proof-favicon" style="--proof-color:${esc(career.color)}" aria-hidden="true">${esc(initial)}</span>
    <span class="proof-main">
      <a class="proof-title" href="${esc(url)}" target="_blank" rel="noopener">${esc(t("portfolioMonth", { n: index + 1, title: career.months[index].title }))}</a>
      <span class="proof-domain">${esc(host)}${esc(path)}</span>
    </span>
    <span class="studio-proof-actions">
      <a class="proof-action" href="${esc(url)}" target="_blank" rel="noopener"
        title="${esc(t("viewProof"))}" aria-label="${esc(t("viewProof"))}"><i data-lucide="external-link"></i></a>
      <button class="proof-action" type="button" title="${esc(t("editProofLink"))}"
        aria-label="${esc(t("editProofLink"))}"
        data-studio-link-edit="${esc(career.slug)}:${index}"><i data-lucide="pencil"></i></button>
      <button class="proof-action proof-action-danger" type="button" title="${esc(t("removeProofLink"))}"
        aria-label="${esc(t("removeProofLink"))}"
        data-studio-link-remove="${esc(career.slug)}:${index}"><i data-lucide="trash-2"></i></button>
    </span>
  </li>`;
}

/* ---------- Completed tracks: certificate grid, two columns ---------- */
function completedPage(d) {
  if (!d.finished.length) {
    return `
      <div class="drawer-section board-card studio-empty">
        <span class="empty-icon"><i data-lucide="award"></i></span>
        <h3>${esc(t("certificatesTitle"))}</h3>
        <p class="next-step">${esc(t("completedEmpty"))}</p>
        <a class="btn btn-ink btn-sm" href="#">${esc(t("browseTracks"))}</a>
      </div>`;
  }
  return `
    <p class="cert-tap-hint"><i data-lucide="mouse-pointer-click"></i> ${esc(t("certTapHint"))}</p>
    <div class="cert-grid">
      ${d.finished.map((career) => {
        const linked = Object.keys(d.links[career.slug] || {}).length;
        return `
        <article class="cert-card">
          <button class="cert-preview" type="button" data-cert="${esc(career.slug)}"
            aria-label="${esc(t("certViewAria", { title: career.title }))}">
            <canvas width="1200" height="850" role="img" data-cert-preview="${esc(career.slug)}"
              aria-hidden="true"></canvas>
            <span class="cert-open-hint" aria-hidden="true"><i data-lucide="expand"></i></span>
          </button>
          <div class="cert-card-meta">
            <span class="portfolio-dot" style="background:${esc(career.color)}"></span>
            <span class="cert-track">${esc(career.title)}</span>
          </div>
          <p class="cert-card-sub">12/12 ${esc(t("proofPlural"))}${linked ? ` · ${linked}/12 ${esc(t("certLinked"))}` : ""}</p>
        </article>`;
      }).join("")}
    </div>`;
}

function drawCertPreviews() {
  const draw = () => document.querySelectorAll("[data-cert-preview]").forEach((canvas) => {
    const career = state.careers.find((c) => c.slug === canvas.dataset.certPreview);
    if (career) drawCertificate(canvas, career, studentName());
  });
  draw();
  if (document.fonts?.ready) document.fonts.ready.then(draw);
}

/* ---------- Settings ---------- */
function settingsPage() {
  const lang = getLang();
  const theme = currentTheme();
  const pace = getPace();
  const seg = (group, value, label, active) => `
    <button class="studio-seg-opt${active ? " active" : ""}" type="button"
      data-setting="${group}:${value}" aria-pressed="${active}">${esc(label)}</button>`;
  const row = (icon, title, body, control) => `
    <div class="studio-setting-row">
      <span class="studio-setting-icon" aria-hidden="true"><i data-lucide="${icon}"></i></span>
      <div class="studio-setting-text">
        <strong>${esc(title)}</strong>
        <span>${esc(body)}</span>
      </div>
      <div class="studio-setting-control">${control}</div>
    </div>`;
  return `
    <div class="drawer-section board-card">
      <h3><i data-lucide="sliders-horizontal"></i> ${esc(t("settingsPreferences"))}</h3>
      ${row("languages", t("settingsLang"), t("settingsLangBody"),
        `<div class="studio-seg" role="group" aria-label="${esc(t("settingsLang"))}">
           ${seg("lang", "en", "English", lang === "en")}
           ${seg("lang", "tl", "Tagalog", lang === "tl")}
         </div>`)}
      ${row(theme === "dark" ? "moon" : "sun", t("settingsTheme"), t("settingsThemeBody"),
        `<div class="studio-seg" role="group" aria-label="${esc(t("settingsTheme"))}">
           ${seg("theme", "light", t("themeLight"), theme === "light")}
           ${seg("theme", "dark", t("themeDark"), theme === "dark")}
         </div>`)}
      ${row("gauge", t("drawerPace"), t("settingsPaceBody"),
        `<div class="studio-seg" role="group" aria-label="${esc(t("drawerPace"))}">
           ${seg("pace", "fast", t("paceFast"), pace === "fast")}
           ${seg("pace", "steady", t("paceSteady"), pace === "steady")}
           ${seg("pace", "relaxed", t("paceRelaxed"), pace === "relaxed")}
         </div>`)}
      ${row("calendar-plus", t("reminderTitle"), t("settingsReminderBody"),
        `<button class="btn btn-sm btn-outline-ink" data-reminder="" type="button">
           <i data-lucide="calendar-plus"></i> ${esc(t("reminderBtn"))}
         </button>`)}
      ${row("graduation-cap", t("studentId"), t("settingsIdBody"),
        `<button class="btn btn-sm btn-outline-ink" id="settingsStudentId" type="button">
           <i data-lucide="graduation-cap"></i> ${esc(t("settingsIdBtn"))}
         </button>`)}
    </div>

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
    </div>

    <div class="drawer-section board-card">
      <h3><i data-lucide="info"></i> ${esc(t("settingsAbout"))}</h3>
      <nav class="studio-legal-links" aria-label="${esc(t("settingsAbout"))}">
        <a href="#privacy"><i data-lucide="shield-check"></i><span>${esc(t("footerPrivacy"))}</span><i data-lucide="chevron-right"></i></a>
        <a href="#terms"><i data-lucide="scroll-text"></i><span>${esc(t("footerTerms"))}</span><i data-lucide="chevron-right"></i></a>
        <a href="https://github.com/MikeyMadeIt/proofuni" target="_blank" rel="noopener"><i data-lucide="github"></i><span>GitHub</span><i data-lucide="external-link"></i></a>
      </nav>
    </div>

    ${feedbackHTML()}

    <div class="drawer-section board-card studio-danger">
      <h3><i data-lucide="trash-2"></i> ${esc(t("resetTitle"))}</h3>
      <p class="next-step">${esc(t("resetBody"))}</p>
      <div class="drawer-actions">
        <button class="btn btn-sm btn-outline-ink studio-danger-btn" data-reset-data type="button">
          <i data-lucide="trash-2"></i> ${esc(t("resetBtn"))}
        </button>
      </div>
    </div>`;
}

/* ---------- Per-render wiring (fresh elements each render) ---------- */
function bindStudioPage(page, d) {
  if (page === "overview") {
    $("#shareProgress")?.addEventListener("click", () => copySummary(d));
  }
  if (page === "proofs") {
    document.querySelectorAll("[data-studio-link-edit]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const [slug, index] = btn.dataset.studioLinkEdit.split(":");
        editingLink = { slug, index: Number(index) };
        renderStudio();
        $("#studioLinkInput")?.focus();
        $("#studioLinkInput")?.select();
      }));
    document.querySelectorAll("[data-studio-link-remove]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const [slug, index] = btn.dataset.studioLinkRemove.split(":");
        removeProofLink(slug, Number(index));
        toast(t("linkRemoved"));
        emitChange({ type: "studio" });
      }));
    $("[data-studio-link-cancel]")?.addEventListener("click", () => {
      editingLink = null;
      renderStudio();
    });
    $("[data-studio-link-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = $("#studioLinkInput").value;
      const url = normalizeProofUrl(raw);
      if (!url) {
        e.target.querySelector(".proof-link-error").classList.remove("d-none");
        $("#studioLinkInput").setAttribute("aria-invalid", "true");
        $("#studioLinkInput").focus();
        return;
      }
      setProofLink(editingLink.slug, editingLink.index, url);
      editingLink = null;
      toast(t("linkSaved"));
      emitChange({ type: "studio" });
    });
  }
  if (page === "settings") {
    document.querySelectorAll("[data-setting]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const [group, value] = btn.dataset.setting.split(":");
        if (group === "lang") {
          if (value !== getLang()) {
            document.dispatchEvent(new CustomEvent("proofuni:lang", { detail: value }));
          }
        } else if (group === "theme") {
          setTheme(value);
          renderStudio();
        } else if (group === "pace") {
          setPace(value);
          toast(t("toastPace", { pace: t({ fast: "paceFast", steady: "paceSteady", relaxed: "paceRelaxed" }[value]) }));
          renderStudio();
        }
      }));
    $("#settingsStudentId")?.addEventListener("click", () =>
      $("#openStudentId")?.click());
  }
}

function copySummary(d) {
  const { proofs, started, finished, links, level } = d;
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
