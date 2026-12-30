/* ============================================================
   proofuni · components/drawer.js
   The track drawer: outcome, pace, proof ledger, 12 month
   briefs, coach prompts, proof links, checklist export,
   certificate + weekly reminder entry points.
   ============================================================ */

import { isOpen, iconFor } from "../core/data.js?v=32";
import { state, isSaved, doneMonths, toggleSavedSlug, toggleMonthDone, emitChange,
         PACES, getPace, setPace, setLastTrack,
         getProofLink, setProofLink, removeProofLink, normalizeProofUrl } from "../core/state.js?v=32";
import { t, getLang } from "../core/i18n.js?v=32";
import { $, esc, refreshIcons, toast, copyText, celebrate, animateBars, popEl } from "../utils/ui.js?v=32";
import { coverStyle, constellationSVG } from "./covers.js?v=32";

let currentSlug = null;
let returnHash = ""; // where closing the drawer goes back to ("" or "#saved")
/* Inline proof-link form state: { index, mode: "log" | "edit" } | null */
let linkForm = null;
let keepOpenIndex = null; // month panel to keep open after link edits

export const drawerOpenSlug = () => currentSlug;

const paceLabel = (key) => t({ fast: "paceFast", steady: "paceSteady", relaxed: "paceRelaxed" }[key]);
const paceHours = (key) => t({ fast: "paceFastHours", steady: "paceSteadyHours", relaxed: "paceRelaxedHours" }[key]);
const CATEGORY_KEYS = { technology: "catTechnology", finance: "catFinance",
  business: "catBusiness", creative: "catCreative" };
const categoryLabel = (career) => CATEGORY_KEYS[career.category]
  ? t(CATEGORY_KEYS[career.category])
  : (career.categoryLabel || career.category);

/** Estimated finish date for the remaining months at the chosen pace. */
export function finishEstimate(career) {
  const paceKey = getPace();
  const pace = PACES[paceKey];
  const remaining = 12 - doneMonths(career.slug).length;
  if (remaining === 0) return t("finishComplete");
  const months = Math.max(1, Math.round(remaining * (pace.months / 12)));
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  const label = date.toLocaleDateString(getLang() === "tl" ? "fil-PH" : "en-US",
    { month: "long", year: "numeric" });
  return t("finishEstimate", {
    pace: paceLabel(paceKey).toLowerCase(), hours: paceHours(paceKey),
    date: label, n: months, monthWord: t(months === 1 ? "monthSingular" : "monthPlural"),
  });
}

/** Coach prompt generated from month data. Round 11 (Michael):
    no format instructions at all — just the context, the pace, and
    "start teaching". TL adds one line asking for a Tagalog reply. */
export function coachPrompt(career, month, index) {
  const pace = PACES[getPace()];
  const lines = [
    `You are my proofuni coach. proofuni is a year-of-proof studio: learning only counts when it ships, and every month lights one node on my evidence file. I'm working the ${career.title} file — 12 monthly briefs, each ending in a published deliverable, not notes.`,
    ``,
    `This month (month ${index + 1} of 12): ${month.title}`,
    `- Learn: ${month.study}`,
    `- Build: ${month.task}`,
    `- Done when: ${month.doneWhen}`,
    `- Deliverable I must publish: ${month.output}`,
    ``,
    `My pace: ${pace.prompt}`,
    ``,
    `Start teaching me right away in your first reply. Assume I'm a motivated beginner with the free tools for this field, and adjust later if I tell you my level, hours, or tools.`,
    ``,
    `Teach me in small steps and check that I understand before moving on. When I show you my work, grade it honestly against the acceptance criteria and tell me exactly what to fix. At the end of the month, help me package and publish the proof so a stranger can verify it in two minutes, then remind me to log it with its public link in my proofuni Studio, so the node lights up in my ledger. No emojis.`,
  ];
  if (getLang() === "tl") {
    lines.push(``, `Please reply in Tagalog (Taglish is fine) — that is the language I learn best in.`);
  }
  return lines.join("\n");
}

/** Markdown proof checklist for the whole track (copy / download). */
export function proofChecklist(career) {
  const done = doneMonths(career.slug);
  const lines = [
    t("checklistHead", { title: career.title }),
    t("checklistSub", { done: done.length }),
    ``,
    ...career.months.flatMap((m, i) => {
      const link = getProofLink(career.slug, i);
      return [
        t("checklistMonth", { mark: done.includes(i) ? "x" : " ", n: i + 1, title: m.title }),
        t("checklistProof", { output: m.output }),
        ...(link ? [t("checklistLink", { url: link })] : []),
      ];
    }),
    ``,
    t("checklistFoot"),
  ];
  return lines.join("\n");
}

function linkFormHTML(index, mode, value) {
  return `
      <form class="proof-link-form" data-link-form="${index}" data-link-mode="${mode}" novalidate>
        <label class="form-label" for="proofLinkInput">${esc(t("proofLinkLabel"))}</label>
        <input id="proofLinkInput" class="form-control" type="text" inputmode="url"
          placeholder="${esc(t("proofLinkPlaceholder"))}" value="${esc(value)}" autocomplete="off"
          aria-describedby="proofLinkError" aria-invalid="false">
        <p class="proof-link-hint">${esc(t("proofLinkHint"))}</p>
        <p class="proof-link-error d-none" id="proofLinkError" role="alert">${esc(t("proofLinkInvalid"))}</p>
        <div class="proof-link-actions">
          <button class="btn btn-ink btn-sm" type="submit">
            <i data-lucide="check"></i> ${esc(t(mode === "log" ? "logProof" : "saveLink"))}
          </button>
          <button class="btn btn-outline-ink btn-sm" type="button" data-link-cancel>${esc(t("cancel"))}</button>
        </div>
      </form>`;
}

function monthHTML(career, month, index, done, isNext) {
  const prompt = encodeURIComponent(coachPrompt(career, month, index));
  const link = getProofLink(career.slug, index);
  const formOpen = Boolean(linkForm && linkForm.index === index);
  const open = Boolean(isNext || formOpen || index === keepOpenIndex);
  return `
  <div class="month-item ${done ? "month-done" : ""} ${open ? "open" : ""}">
    <button class="month-head" type="button" data-month-toggle="${index}" aria-expanded="${open}">
      <span class="month-num">${esc(t("briefWord"))} ${String(index + 1).padStart(2, "0")}/12</span>
      <span class="month-title">${esc(month.title)}</span>
      ${done ? `<i data-lucide="check-circle-2" class="month-check"></i>` : ""}
      <i data-lucide="chevron-down" class="month-chevron"></i>
    </button>
    <div class="month-panel"><div class="month-panel-inner"><div class="month-body">
        <div class="month-field"><b>${esc(t("fieldLearn"))}</b>${esc(month.study)}</div>
        <div class="month-field"><b>${esc(t("fieldBuild"))}</b>${esc(month.task)}</div>
        <div class="month-field acceptance"><b><i data-lucide="list-checks"></i> ${esc(t("fieldDone"))}</b><span>${esc(month.doneWhen)}</span></div>
        <div class="month-field proof deliverable"><b><i data-lucide="package-check"></i> ${esc(t("fieldProof"))}</b><span>${esc(month.output)}</span></div>
        ${link && !formOpen ? `
        <div class="proof-link-row">
          <i data-lucide="link-2" aria-hidden="true"></i>
          <a href="${esc(link)}" target="_blank" rel="noopener">${esc(t("viewProof"))}</a>
          <span class="proof-link-url">${esc(link.replace(/^https?:\/\//, ""))}</span>
          <button class="proof-link-mini" type="button" data-link-edit="${index}">${esc(t("editProofLink"))}</button>
          <button class="proof-link-mini" type="button" data-link-remove="${index}">${esc(t("removeProofLink"))}</button>
        </div>` : ""}
        ${formOpen ? linkFormHTML(index, linkForm.mode, linkForm.mode === "edit" ? link : "") : ""}
        <div class="month-actions">
          <button class="btn btn-ink btn-sm" data-copy-prompt="${index}"><i data-lucide="copy"></i> ${esc(t("copyPrompt"))}</button>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://chatgpt.com/?q=${prompt}">${esc(t("openChatgpt"))}</a>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://claude.ai/new?q=${prompt}">${esc(t("openClaude"))}</a>
          ${done
            ? `<button class="btn btn-sm btn-outline-ink" data-toggle-month="${index}">${esc(t("undoProof"))}</button>`
            : `<button class="btn btn-sm btn-ink" data-log-month="${index}">${esc(t("logProof"))}</button>`}
          ${done && !link && !formOpen
            ? `<button class="btn btn-sm btn-outline-ink" data-link-add="${index}"><i data-lucide="link-2"></i> ${esc(t("addProofLink"))}</button>` : ""}
        </div>
    </div></div></div>
  </div>`;
}

function plateHTML(career, suffix) {
  const kicker = `${t("dossierKicker")} · ${t("trackWord")} ${String(career.vol).padStart(2, "0")} · ${esc(categoryLabel(career))}${suffix}`;
  const done = doneMonths(career.slug);
  return `
    <div class="drawer-plate dossier-plate evidence-plate" style="${coverStyle(career)}">
      <span class="ev-crop tl"></span><span class="ev-crop bl"></span><span class="ev-crop br"></span>
      <span class="ev-ghost" aria-hidden="true">${String(career.vol).padStart(2, "0")}</span>
      <p class="drawer-kicker">${kicker}</p>
      <h2 class="drawer-title">${esc(career.title)}</h2>
      <div class="dossier-stats" aria-label="${esc(t("dossierKicker"))}">
        <span><i data-lucide="clipboard-list"></i>${esc(t("dossierBriefs"))}</span>
        <span><i data-lucide="gauge"></i>${esc(t("dossierPace", { pace: paceLabel(getPace()) }))}</span>
        <span><i data-lucide="badge-check"></i>${esc(t("dossierLogged", { done: done.length }))}</span>
      </div>
      <div class="ev-constellation">${constellationSVG(career, done, { wide: true })}
        <span class="ev-seal" aria-hidden="true"><i data-lucide="${esc(iconFor(career))}"></i></span>
      </div>
    </div>`;
}

function drawerBody(career) {
  const saved = isSaved(career.slug);

  if (!isOpen(career)) {
    return `
      ${plateHTML(career, "")}
      <div class="locked-note">
        <span class="empty-icon"><i data-lucide="lock"></i></span>
        <h3>${esc(t("lockedTitle"))}</h3>
        <p>${esc(t("lockedBody"))}</p>
        <button class="btn ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(career.slug)}">
          <i data-lucide="bookmark"></i> ${esc(t(saved ? "savedToBoardBtn" : "saveToBoardBtn"))}
        </button>
      </div>`;
  }

  const done = doneMonths(career.slug);
  const pct = Math.round((done.length / 12) * 100);
  const nextIndex = career.months.findIndex((_, i) => !done.includes(i));
  const pace = getPace();
  const contentNote = t("trackContentNote");
  return `
    ${plateHTML(career, "")}
    <div class="drawer-section">
      <h3><i data-lucide="target"></i> ${esc(t("drawerOutcome"))}</h3>
      <p class="muted" style="margin:0">${esc(career.goal)}</p>
      ${contentNote ? `<p class="muted track-content-note">${esc(contentNote)}</p>` : ""}
    </div>
    <div class="drawer-section field-kit">
      <h3><i data-lucide="briefcase"></i> ${esc(t("fieldKit"))}</h3>
      <p class="muted field-kit-sub">${esc(t("fieldKitSub"))}</p>
      <div class="kit-grid">
        <a class="kit-card" href="${esc(career.resource.url)}" target="_blank" rel="noopener">
          <span class="kit-icon"><i data-lucide="graduation-cap"></i></span>
          <span class="kit-text"><small>${esc(t("drawerStartFree"))} · ${esc(t("kitFree"))}</small><strong>${esc(career.resource.title)}</strong></span>
          <span class="kit-open">${esc(t("kitOpen"))}<i data-lucide="external-link"></i></span>
        </a>
        ${career.repo ? `<a class="kit-card" href="${esc(career.repo.url)}" target="_blank" rel="noopener">
          <span class="kit-icon"><i data-lucide="github"></i></span>
          <span class="kit-text"><small>${esc(t("drawerReference"))} · ${esc(t("kitFree"))}</small><strong>${esc(career.repo.title)}</strong></span>
          <span class="kit-open">${esc(t("kitOpen"))}<i data-lucide="external-link"></i></span>
        </a>` : ""}
      </div>
    </div>
    <div class="drawer-section">
      <h3><i data-lucide="gauge"></i> ${esc(t("drawerPace"))}</h3>
      <p class="muted" style="margin:0 0 .4rem">${esc(t("paceNote"))}</p>
      <div class="pace-row" role="group" aria-label="${esc(t("paceGroup"))}">
        ${Object.entries(PACES).map(([key, p]) => `
          <button type="button" class="pace-btn ${key === pace ? "active" : ""}" data-pace="${key}" aria-pressed="${key === pace}">
            ${esc(paceLabel(key))}<small>${esc(t("paceMonths", { n: p.months }))}</small><small>${esc(paceHours(key))}</small>
          </button>`).join("")}
      </div>
      <p class="next-step" style="margin-bottom:0">${esc(finishEstimate(career))}</p>
    </div>
    <div class="drawer-section">
      <h3><i data-lucide="badge-check"></i> ${esc(t("drawerLedger", { done: done.length }))}</h3>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" data-fill="${pct}" data-bar-key="drawer-${esc(career.slug)}-${pct}" style="width:${pct}%"></div>
      </div>
      <p class="next-step">${nextIndex === -1
        ? t("drawerComplete")
        : t("drawerNext", { n: nextIndex + 1, title: esc(career.months[nextIndex].title) })}</p>
      <div class="drawer-actions">
        <button class="btn btn-sm ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(career.slug)}">
          <i data-lucide="bookmark"></i> ${esc(t(saved ? "savedBtn" : "saveTrackBtn"))}
        </button>
        <button class="btn btn-sm btn-outline-ink" data-copy-checklist><i data-lucide="clipboard-list"></i> ${esc(t("copyChecklist"))}</button>
        <button class="btn btn-sm btn-outline-ink" data-download-checklist><i data-lucide="download"></i> ${esc(t("checklistMd"))}</button>
        <button class="btn btn-sm btn-outline-ink" data-reminder="${esc(career.slug)}"><i data-lucide="calendar-plus"></i> ${esc(t("reminderBtn"))}</button>
        ${done.length === 12
          ? `<button class="btn btn-sm btn-ink" data-cert="${esc(career.slug)}"><i data-lucide="award"></i> ${esc(t("getCertificate"))}</button>` : ""}
      </div>
    </div>
    <div class="month-list">
      ${career.months.map((m, i) => monthHTML(career, m, i, done.includes(i), i === nextIndex)).join("")}
    </div>`;
}

let lastFocus = null;

export function openBook(slug, { pushHash = true, from = null, preserveScroll = false } = {}) {
  const career = state.careers.find((c) => c.slug === slug);
  if (!career) return;
  const drawer = $("#bookDrawer");
  const wasOpen = currentSlug !== null;
  if (currentSlug !== slug) { linkForm = null; keepOpenIndex = null; }
  const scrollTop = preserveScroll ? drawer.scrollTop : 0;
  if (from !== null) returnHash = from;
  if (!wasOpen) lastFocus = document.activeElement;
  currentSlug = slug;
  if (isOpen(career)) setLastTrack(slug);
  if (pushHash && location.hash !== "#" + slug) history.pushState(null, "", "#" + slug);
  const content = $("#drawerContent");
  content.innerHTML = drawerBody(career);
  content.classList.toggle("drawer-enter", !wasOpen);
  animateBars(content);
  drawer.classList.add("open");
  drawer.removeAttribute("inert");
  drawer.setAttribute("aria-hidden", "false");
  $("#drawerBackdrop").classList.remove("d-none");
  document.body.style.overflow = "hidden";
  drawer.scrollTop = scrollTop;
  refreshIcons();
  if (!wasOpen) $("#drawerClose").focus({ preventScroll: true });
}

export function closeBook({ pushHash = true } = {}) {
  if (!currentSlug) return;
  currentSlug = null;
  linkForm = null;
  const drawer = $("#bookDrawer");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  drawer.setAttribute("inert", "");
  const focusSlug = lastFocus?.dataset?.slug;
  const focusEl = lastFocus;
  lastFocus = null;
  $("#drawerBackdrop").classList.add("d-none");
  document.body.style.overflow = "";
  emitChange({ type: "close" }); // continue card / stats may need the latest track
  // The grid re-renders on change, replacing the folder element —
  // refocus its replacement so keyboard users keep their place.
  const target = (focusEl && document.contains(focusEl)) ? focusEl
    : focusSlug ? document.querySelector(`[data-slug="${focusSlug}"]`) : null;
  if (target) target.focus({ preventScroll: true });
  if (pushHash) {
    const target = returnHash || location.pathname + location.search;
    history.pushState(null, "", target);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
}

/** Save/unsave from anywhere; keeps every view in sync. */
export function toggleSaved(slug) {
  const removed = toggleSavedSlug(slug);
  toast(t(removed ? "toastRemovedBoard" : "toastSaved"));
  // Targeted update only: save buttons + badge (+ saved-page card
  // removal). The grid behind never re-renders or re-animates.
  emitChange({ type: "saved", slug, removed });
  popEl(document.querySelector(`[data-save="${CSS.escape(slug)}"]`));
  document.querySelectorAll(".saved-count").forEach(popEl);
  // Drawer save button flips in place — no drawer re-render.
  document.querySelectorAll(`[data-drawer-save="${CSS.escape(slug)}"]`).forEach((btn) => {
    const locked = Boolean(btn.closest(".locked-note"));
    const label = removed
      ? t(locked ? "saveToBoardBtn" : "saveTrackBtn")
      : t(locked ? "savedToBoardBtn" : "savedBtn");
    btn.classList.toggle("btn-ink", removed);
    btn.classList.toggle("btn-outline-ink", !removed);
    const textNode = [...btn.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (textNode) textNode.textContent = ` ${label}`;
    else btn.append(` ${label}`);
    popEl(btn);
  });
}

function afterLog(index, originEl) {
  keepOpenIndex = index; // stay on this month so Edit link is right there
  const doneCount = doneMonths(currentSlug).length;
  if (doneCount === 12) toast(t("toastTrackComplete"));
  else if (doneCount === 6) toast(t("toastHalfway"));
  else if (doneCount === 1) toast(t("toastFirstProof"));
  else toast(t("toastProofLogged", { n: index + 1, done: doneCount }));
  emitChange({ type: "progress", slug: currentSlug });
  openBook(currentSlug, { pushHash: false, preserveScroll: true });
  celebrate(originEl);
  const item = document.querySelectorAll(".month-item")[index];
  if (item) item.classList.add("proof-stamped");
}

function undoMonth(index) {
  keepOpenIndex = index;
  toggleMonthDone(currentSlug, index);
  toast(t(getProofLink(currentSlug, index) ? "toastMonthRemovedLink" : "toastMonthRemoved", { n: index + 1 }));
  emitChange({ type: "progress", slug: currentSlug });
  openBook(currentSlug, { pushHash: false, preserveScroll: true });
}

export function bindDrawer() {
  const content = $("#drawerContent");
  content.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-link-form]");
    if (!form) return;
    e.preventDefault();
    const index = Number(form.dataset.linkForm);
    const mode = form.dataset.linkMode;
    const raw = form.querySelector("#proofLinkInput").value;
    const url = normalizeProofUrl(raw);
    if (raw.trim() && !url) {
      form.querySelector(".proof-link-error").classList.remove("d-none");
      form.querySelector("#proofLinkInput").setAttribute("aria-invalid", "true");
      form.querySelector("#proofLinkInput").focus();
      return;
    }
    if (url) setProofLink(currentSlug, index, url);
    else if (mode === "edit") removeProofLink(currentSlug, index);
    linkForm = null;
    if (mode === "log") {
      toggleMonthDone(currentSlug, index);
      afterLog(index, form);
    } else {
      keepOpenIndex = index;
      toast(t(url ? "linkSaved" : "linkRemoved"));
      emitChange({ type: "progress", slug: currentSlug });
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
    }
  });

  content.addEventListener("click", (e) => {
    const head = e.target.closest("[data-month-toggle]");
    if (head) {
      keepOpenIndex = null;
      const item = head.closest(".month-item");
      const willOpen = !item.classList.contains("open");
      document.querySelectorAll(".month-item.open").forEach((el) => {
        el.classList.remove("open");
        el.querySelector(".month-head").setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        item.classList.add("open");
        head.setAttribute("aria-expanded", "true");
      }
      return;
    }
    const paceBtn = e.target.closest("[data-pace]");
    if (paceBtn) {
      setPace(paceBtn.dataset.pace);
      toast(t("toastPace", { pace: paceLabel(paceBtn.dataset.pace) }));
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
      return;
    }
    const save = e.target.closest("[data-drawer-save]");
    if (save) { toggleSaved(save.dataset.drawerSave); return; }

    const logBtn = e.target.closest("[data-log-month]");
    if (logBtn) {
      linkForm = { index: Number(logBtn.dataset.logMonth), mode: "log" };
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
      $("#proofLinkInput")?.focus({ preventScroll: false });
      return;
    }
    const addLink = e.target.closest("[data-link-add]");
    if (addLink) {
      linkForm = { index: Number(addLink.dataset.linkAdd), mode: "edit" };
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
      $("#proofLinkInput")?.focus();
      return;
    }
    const editLink = e.target.closest("[data-link-edit]");
    if (editLink) {
      linkForm = { index: Number(editLink.dataset.linkEdit), mode: "edit" };
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
      $("#proofLinkInput")?.focus();
      return;
    }
    if (e.target.closest("[data-link-cancel]")) {
      keepOpenIndex = linkForm?.index ?? keepOpenIndex;
      linkForm = null;
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
      return;
    }
    const removeLink = e.target.closest("[data-link-remove]");
    if (removeLink) {
      keepOpenIndex = Number(removeLink.dataset.linkRemove);
      removeProofLink(currentSlug, keepOpenIndex);
      toast(t("linkRemoved"));
      emitChange({ type: "progress", slug: currentSlug });
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
      return;
    }

    const career = state.careers.find((c) => c.slug === currentSlug);
    if (e.target.closest("[data-copy-checklist]")) {
      copyText(proofChecklist(career), t("checklistCopied"));
      return;
    }
    if (e.target.closest("[data-download-checklist]")) {
      const blob = new Blob([proofChecklist(career)], { type: "text/markdown" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `proofuni-${career.slug}-proof-checklist.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast(t("checklistDownloaded"));
      return;
    }
    const copy = e.target.closest("[data-copy-prompt]");
    if (copy) {
      const i = Number(copy.dataset.copyPrompt);
      copyText(coachPrompt(career, career.months[i], i), t("promptCopied"));
      return;
    }
    const toggle = e.target.closest("[data-toggle-month]");
    if (toggle) undoMonth(Number(toggle.dataset.toggleMonth));
  });
  $("#drawerClose").addEventListener("click", () => closeBook());
  $("#drawerBackdrop").addEventListener("click", () => closeBook());
  document.addEventListener("keydown", (e) => {
    if (!currentSlug) return;
    // A modal above the drawer (certificate/reminder/ID) owns Escape.
    if (document.querySelector(".modal.show")) return;
    if (e.key === "Escape") { closeBook(); return; }
    if (e.key !== "Tab") return;
    // aria-modal drawer: keep keyboard focus inside it.
    const drawer = $("#bookDrawer");
    const focusables = [...drawer.querySelectorAll(
      'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    } else if (!drawer.contains(document.activeElement)) {
      e.preventDefault(); first.focus();
    }
  }, true); // capture: see .modal.show before Bootstrap's own Esc handler removes it
}
