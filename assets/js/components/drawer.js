/* ============================================================
   proofuni · components/drawer.js
   The track drawer: outcome, pace, proof ledger, 12 month
   briefs, coach prompts, proof checklist export.
   ============================================================ */

import { isOpen, iconFor } from "../core/data.js?v=13";
import { state, isSaved, doneMonths, toggleSavedSlug, toggleMonthDone, emitChange,
         PACES, getPace, setPace, setLastTrack } from "../core/state.js?v=13";
import { $, esc, refreshIcons, toast, copyText, celebrate } from "../utils/ui.js?v=13";

let currentSlug = null;
let returnHash = ""; // where closing the drawer goes back to ("" or "#saved")

export const drawerOpenSlug = () => currentSlug;

/** Estimated finish date for the remaining months at the chosen pace. */
export function finishEstimate(career) {
  const pace = PACES[getPace()];
  const remaining = 12 - doneMonths(career.slug).length;
  if (remaining === 0) return "Track complete";
  const months = Math.max(1, Math.round(remaining * (pace.months / 12)));
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  const label = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return `At a ${pace.label.toLowerCase()} pace (${pace.hours}), you finish around ${label} — about ${months} calendar ${months === 1 ? "month" : "months"} from now.`;
}

/** Coach prompt generated from month data. Round 11 (Michael):
    no format instructions at all — just the context, the pace, and
    "start teaching". The AI replies however it naturally would. */
export function tutorPrompt(career, month, index) {
  const pace = PACES[getPace()];
  return [
    `You are my proofuni coach. I'm on the ${career.title} track: 12 months, and every month ends with a published piece of proof, not just notes.`,
    ``,
    `This month (month ${index + 1} of 12): ${month.title}`,
    `- Learn: ${month.study}`,
    `- Build: ${month.task}`,
    `- Done when: ${month.doneWhen}`,
    `- Proof I must publish: ${month.output}`,
    ``,
    `My pace: ${pace.prompt}`,
    ``,
    `Start teaching me right away in your first reply. Assume I'm a motivated beginner with the free tools for this field, and adjust later if I tell you my level, hours, or tools.`,
    ``,
    `Teach me in small steps and check that I understand before moving on. When I show you my work, grade it honestly against the "done when" line and tell me exactly what to fix. At the end of the month, help me package the proof so a stranger can verify it in two minutes. No emojis.`,
  ].join("\n");
}

/** Markdown proof checklist for the whole track (copy / download). */
export function proofChecklist(career) {
  const done = doneMonths(career.slug);
  const lines = [
    `# proofuni — ${career.title} track`,
    `12 months. 12 proofs. ${done.length}/12 logged.`,
    ``,
    ...career.months.map((m, i) =>
      `- [${done.includes(i) ? "x" : " "}] Month ${i + 1}: ${m.title}\n  Proof: ${m.output}`),
    ``,
    `Generated at proofuni — proof every month.`,
  ];
  return lines.join("\n");
}

function monthHTML(career, month, index, done, isNext) {
  const prompt = encodeURIComponent(tutorPrompt(career, month, index));
  return `
  <div class="month-item ${done ? "month-done" : ""} ${isNext ? "open" : ""}">
    <button class="month-head" type="button" data-month-toggle="${index}" aria-expanded="${isNext}">
      <span class="month-num">Month ${index + 1}</span>
      <span class="month-title">${esc(month.title)}</span>
      ${done ? `<i data-lucide="check-circle-2" class="month-check"></i>` : ""}
      <i data-lucide="chevron-down" class="month-chevron"></i>
    </button>
    <div class="month-panel"><div class="month-panel-inner"><div class="month-body">
        <div class="month-field"><b>Learn</b>${esc(month.study)}</div>
        <div class="month-field"><b>Build</b>${esc(month.task)}</div>
        <div class="month-field"><b>Done when</b>${esc(month.doneWhen)}</div>
        <div class="month-field proof"><b>Proof artifact</b>${esc(month.output)}</div>
        <div class="month-actions">
          <button class="btn btn-ink btn-sm" data-copy-prompt="${index}"><i data-lucide="copy"></i> Copy prompt</button>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://chatgpt.com/?q=${prompt}">Open ChatGPT</a>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://claude.ai/new?q=${prompt}">Open Claude</a>
          <button class="btn btn-sm ${done ? "btn-outline-ink" : "btn-ink"}" data-toggle-month="${index}">
            ${done ? "Undo proof" : "Log proof"}
          </button>
        </div>
    </div></div></div>
  </div>`;
}

function plateHTML(career, suffix) {
  const kicker = `Track ${String(career.vol).padStart(2, "0")} · ${esc(career.categoryLabel || career.category)}${suffix}`;
  return `
    <div class="drawer-plate" style="--folder:${esc(career.color)}">
      <span class="drawer-plate-watermark" aria-hidden="true"><i data-lucide="${esc(iconFor(career))}"></i></span>
      <span class="drawer-plate-icon" aria-hidden="true"><i data-lucide="${esc(iconFor(career))}"></i></span>
      <p class="drawer-kicker">${kicker}</p>
      <h2 class="drawer-title">${esc(career.title)}</h2>
    </div>`;
}

function drawerBody(career) {
  const saved = isSaved(career.slug);

  if (!isOpen(career)) {
    return `
      ${plateHTML(career, "")}
      <div class="locked-note">
        <span class="empty-icon"><i data-lucide="lock"></i></span>
        <h3>This track is still being written</h3>
        <p>Save it to your board and check back — new tracks open as their 12 proof briefs are finished.</p>
        <button class="btn ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(career.slug)}">
          <i data-lucide="bookmark"></i> ${saved ? "Saved to your board" : "Save to my board"}
        </button>
      </div>`;
  }

  const done = doneMonths(career.slug);
  const pct = Math.round((done.length / 12) * 100);
  const nextIndex = career.months.findIndex((_, i) => !done.includes(i));
  const pace = getPace();
  return `
    ${plateHTML(career, " · 12 proofs")}
    <div class="drawer-section">
      <h3><i data-lucide="target"></i> The outcome</h3>
      <p class="muted" style="margin:0">${esc(career.goal)}</p>
      <div class="drawer-resource">
        <p class="resource-row"><i data-lucide="book-open"></i><span>Start free:
        <a href="${esc(career.resource.url)}" target="_blank" rel="noopener">${esc(career.resource.title)}</a></span></p>
        ${career.repo ? `<p class="resource-row"><i data-lucide="github"></i><span>Reference:
        <a href="${esc(career.repo.url)}" target="_blank" rel="noopener">${esc(career.repo.title)}</a></span></p>` : ""}
      </div>
    </div>
    <div class="drawer-section">
      <h3><i data-lucide="gauge"></i> Your pace</h3>
      <p class="muted" style="margin:0 0 .4rem">Twelve months is the map, not a deadline.</p>
      <div class="pace-row" role="group" aria-label="Choose your pace">
        ${Object.entries(PACES).map(([key, p]) => `
          <button type="button" class="pace-btn ${key === pace ? "active" : ""}" data-pace="${key}" aria-pressed="${key === pace}">
            ${p.label}<small>${p.months} months</small><small>${p.hours}</small>
          </button>`).join("")}
      </div>
      <p class="next-step" style="margin-bottom:0">${esc(finishEstimate(career))}</p>
    </div>
    <div class="drawer-section">
      <h3><i data-lucide="badge-check"></i> Your proof ledger — ${done.length}/12 proofs</h3>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" style="width:${pct}%"></div>
      </div>
      <p class="next-step">${nextIndex === -1
        ? "<strong>Track complete.</strong> Twelve proofs published — that is a portfolio."
        : `<strong>Next proof:</strong> Month ${nextIndex + 1} — ${esc(career.months[nextIndex].title)}`}</p>
      <div class="drawer-actions">
        <button class="btn btn-sm ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(career.slug)}">
          <i data-lucide="bookmark"></i> ${saved ? "Saved" : "Save track"}
        </button>
        <button class="btn btn-sm btn-outline-ink" data-copy-checklist><i data-lucide="clipboard-list"></i> Copy checklist</button>
        <button class="btn btn-sm btn-outline-ink" data-download-checklist><i data-lucide="download"></i> Checklist .md</button>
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
  const scrollTop = preserveScroll ? drawer.scrollTop : 0;
  if (from !== null) returnHash = from;
  if (!wasOpen) lastFocus = document.activeElement;
  currentSlug = slug;
  if (isOpen(career)) setLastTrack(slug);
  if (pushHash && location.hash !== "#" + slug) history.pushState(null, "", "#" + slug);
  $("#drawerContent").innerHTML = drawerBody(career);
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
  const drawer = $("#bookDrawer");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  drawer.setAttribute("inert", "");
  const focusSlug = lastFocus?.dataset?.slug;
  const focusEl = lastFocus;
  lastFocus = null;
  $("#drawerBackdrop").classList.add("d-none");
  document.body.style.overflow = "";
  emitChange(); // continue card / stats may need the latest track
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
  toast(removed ? "Removed from your board." : "Saved to your board.");
  emitChange();
  if (currentSlug === slug) openBook(slug, { pushHash: false, preserveScroll: true });
}

function toggleMonth(index, originEl) {
  const removed = toggleMonthDone(currentSlug, index);
  const doneCount = doneMonths(currentSlug).length;
  if (removed) {
    toast(`Month ${index + 1} proof removed.`);
  } else if (doneCount === 12) {
    toast("Track complete — twelve proofs, one portfolio.");
  } else if (doneCount === 6) {
    toast("Halfway there — six proofs logged.");
  } else if (doneCount === 1) {
    toast("First proof logged. Eleven to go.");
  } else {
    toast(`Proof logged. Month ${index + 1} done — ${doneCount}/12.`);
  }
  emitChange();
  openBook(currentSlug, { pushHash: false, preserveScroll: true });
  if (!removed) {
    celebrate(originEl);
    const item = document.querySelectorAll(".month-item")[index];
    if (item) item.classList.add("proof-stamped");
  }
}

export function bindDrawer() {
  $("#drawerContent").addEventListener("click", (e) => {
    const head = e.target.closest("[data-month-toggle]");
    if (head) {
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
      toast(`Pace set: ${PACES[paceBtn.dataset.pace].label}. Coach prompts updated.`);
      openBook(currentSlug, { pushHash: false, preserveScroll: true });
      return;
    }
    const save = e.target.closest("[data-drawer-save]");
    if (save) { toggleSaved(save.dataset.drawerSave); return; }

    const career = state.careers.find((c) => c.slug === currentSlug);
    if (e.target.closest("[data-copy-checklist]")) {
      copyText(proofChecklist(career), "Proof checklist copied.");
      return;
    }
    if (e.target.closest("[data-download-checklist]")) {
      const blob = new Blob([proofChecklist(career)], { type: "text/markdown" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `proofuni-${career.slug}-proof-checklist.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("Proof checklist downloaded.");
      return;
    }
    const copy = e.target.closest("[data-copy-prompt]");
    if (copy) {
      const i = Number(copy.dataset.copyPrompt);
      copyText(tutorPrompt(career, career.months[i], i), "Coach prompt copied. Paste it into ChatGPT or Claude.");
      return;
    }
    const toggle = e.target.closest("[data-toggle-month]");
    if (toggle) toggleMonth(Number(toggle.dataset.toggleMonth), toggle);
  });
  $("#drawerClose").addEventListener("click", () => closeBook());
  $("#drawerBackdrop").addEventListener("click", () => closeBook());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && currentSlug) closeBook();
  });
}
