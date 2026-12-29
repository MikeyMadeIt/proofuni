/* ============================================================
   proofuni · components/drawer.js
   The book drawer: goal, resources, progress, 12 month
   accordions, tutor prompts, mark-complete.
   ============================================================ */

import { isOpen } from "../core/data.js?v=4";
import { state, isSaved, doneMonths, toggleSavedSlug, toggleMonthDone, emitChange } from "../core/state.js?v=4";
import { $, esc, refreshIcons, toast, copyText } from "../utils/ui.js?v=4";
import { animalSVG } from "./animals.js?v=4";

let currentSlug = null;
let returnHash = ""; // where closing the drawer goes back to ("" or "#saved")

export const drawerOpenSlug = () => currentSlug;

/** Tutor prompt generated from month data — never stored 600 times. */
export function tutorPrompt(career, month, index) {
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

function monthHTML(career, month, index, done, isNext) {
  const prompt = encodeURIComponent(tutorPrompt(career, month, index));
  return `
  <div class="month-item ${done ? "month-done" : ""} ${isNext ? "open" : ""}">
    <button class="month-head" type="button" data-month-toggle="${index}" aria-expanded="${isNext}">
      <span class="month-num">MONTH ${String(index + 1).padStart(2, "0")}</span>
      <span class="month-title">${esc(month.title)}</span>
      ${done ? `<i data-lucide="check-circle-2" class="month-check"></i>` : ""}
      <i data-lucide="chevron-down" class="month-chevron"></i>
    </button>
    <div class="month-panel"><div class="month-panel-inner"><div class="month-body">
        <div class="month-field"><b>Study</b>${esc(month.study)}</div>
        <div class="month-field"><b>Practical task</b>${esc(month.task)}</div>
        <div class="month-field"><b>Done when</b>${esc(month.doneWhen)}</div>
        <div class="month-field proof"><b>Proof to publish</b>${esc(month.output)}</div>
        <div class="month-actions">
          <button class="btn btn-ink btn-sm" data-copy-prompt="${index}"><i data-lucide="copy"></i> Copy tutor prompt</button>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://chatgpt.com/?q=${prompt}">Open ChatGPT</a>
          <a class="btn btn-outline-ink btn-sm" target="_blank" rel="noopener"
             href="https://claude.ai/new?q=${prompt}">Open Claude</a>
          <button class="btn btn-sm ${done ? "btn-outline-ink" : "btn-ink"}" data-toggle-month="${index}">
            ${done ? "Undo complete" : "Mark complete"}
          </button>
        </div>
    </div></div></div>
  </div>`;
}

function drawerBody(career) {
  const saved = isSaved(career.slug);
  const kicker = `Vol. ${String(career.vol).padStart(2, "0")} · ${esc(career.categoryLabel || career.category)}`;

  if (!isOpen(career)) {
    return `
      <div class="drawer-plate" style="background:${esc(career.color)}">
        ${animalSVG(career.category)}
        <p class="drawer-kicker">${kicker}</p>
        <h2 class="drawer-title">${esc(career.title)}</h2>
      </div>
      <div class="locked-note">
        <span class="empty-icon"><i data-lucide="lock"></i></span>
        <h3>This volume is still being written</h3>
        <p>Save it to your shelf and check back — new volumes unlock as they are finished.</p>
        <button class="btn ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(career.slug)}">
          <i data-lucide="bookmark"></i> ${saved ? "Saved to your shelf" : "Save to my shelf"}
        </button>
      </div>`;
  }

  const done = doneMonths(career.slug);
  const pct = Math.round((done.length / 12) * 100);
  const nextIndex = career.months.findIndex((_, i) => !done.includes(i));
  return `
    <div class="drawer-plate" style="background:${esc(career.color)}">
      ${animalSVG(career.category)}
      <p class="drawer-kicker">${kicker} · 12 months</p>
      <h2 class="drawer-title">${esc(career.title)}</h2>
    </div>
    <p class="drawer-goal">${esc(career.goal)}</p>
    <div class="drawer-section">
      <h3><i data-lucide="book-open"></i> Primary free resource</h3>
      <a href="${esc(career.resource.url)}" target="_blank" rel="noopener">${esc(career.resource.title)}</a>
      <span class="muted"> — ${esc(career.resource.note || "Free")}</span>
      ${career.repo ? `<div class="mt-2"><i data-lucide="github"></i>
        <a href="${esc(career.repo.url)}" target="_blank" rel="noopener">${esc(career.repo.title)}</a>
        <span class="muted"> — reference repo / community</span></div>` : ""}
    </div>
    <div class="drawer-section">
      <h3><i data-lucide="badge-check"></i> Your progress — ${done.length}/12 proofs</h3>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" style="width:${pct}%"></div>
      </div>
      <p class="next-step">${nextIndex === -1
        ? "<strong>Volume complete.</strong> Twelve proofs published — that is a portfolio."
        : `<strong>Next step:</strong> Month ${nextIndex + 1} — ${esc(career.months[nextIndex].title)}`}</p>
      <button class="btn btn-sm ${saved ? "btn-outline-ink" : "btn-ink"}" data-drawer-save="${esc(career.slug)}">
        <i data-lucide="bookmark"></i> ${saved ? "Saved" : "Save book"}
      </button>
    </div>
    <div class="month-list">
      ${career.months.map((m, i) => monthHTML(career, m, i, done.includes(i), i === nextIndex)).join("")}
    </div>`;
}

export function openBook(slug, { pushHash = true, from = null } = {}) {
  const career = state.careers.find((c) => c.slug === slug);
  if (!career) return;
  if (from !== null) returnHash = from;
  currentSlug = slug;
  if (pushHash && location.hash !== "#" + slug) history.pushState(null, "", "#" + slug);
  $("#drawerContent").innerHTML = drawerBody(career);
  $("#bookDrawer").classList.add("open");
  $("#bookDrawer").setAttribute("aria-hidden", "false");
  $("#drawerBackdrop").classList.remove("d-none");
  document.body.style.overflow = "hidden";
  $("#bookDrawer").scrollTop = 0;
  refreshIcons();
}

export function closeBook({ pushHash = true } = {}) {
  if (!currentSlug) return;
  currentSlug = null;
  $("#bookDrawer").classList.remove("open");
  $("#bookDrawer").setAttribute("aria-hidden", "true");
  $("#drawerBackdrop").classList.add("d-none");
  document.body.style.overflow = "";
  if (pushHash) {
    const target = returnHash || location.pathname + location.search;
    history.pushState(null, "", target);
    // pushState does not fire hashchange — let the router sync the view.
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
}

/** Save/unsave from anywhere; keeps every view in sync. */
export function toggleSaved(slug) {
  const removed = toggleSavedSlug(slug);
  toast(removed ? "Removed from your shelf." : "Saved to your shelf.");
  emitChange();
  if (currentSlug === slug) openBook(slug, { pushHash: false });
}

function toggleMonth(index) {
  const removed = toggleMonthDone(currentSlug, index);
  toast(removed ? `Month ${index + 1} marked not complete.` : `Proof logged. Month ${index + 1} complete.`);
  emitChange();
  openBook(currentSlug, { pushHash: false });
}

export function bindDrawer() {
  $("#drawerContent").addEventListener("click", (e) => {
    const head = e.target.closest("[data-month-toggle]");
    if (head) {
      const item = head.closest(".month-item");
      const willOpen = !item.classList.contains("open");
      // One month open at a time, like a real accordion.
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
    const save = e.target.closest("[data-drawer-save]");
    if (save) { toggleSaved(save.dataset.drawerSave); return; }

    const copy = e.target.closest("[data-copy-prompt]");
    if (copy) {
      const career = state.careers.find((c) => c.slug === currentSlug);
      const i = Number(copy.dataset.copyPrompt);
      copyText(tutorPrompt(career, career.months[i], i), "Tutor prompt copied. Paste it into ChatGPT or Claude.");
      return;
    }

    const toggle = e.target.closest("[data-toggle-month]");
    if (toggle) toggleMonth(Number(toggle.dataset.toggleMonth));
  });
  $("#drawerClose").addEventListener("click", () => closeBook());
  $("#drawerBackdrop").addEventListener("click", () => closeBook());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && currentSlug) closeBook();
  });
}
