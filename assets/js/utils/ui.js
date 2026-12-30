/* ============================================================
   proofuni · utils/ui.js
   Tiny shared UI helpers: DOM lookup, escaping, icons, toast,
   clipboard.
   ============================================================ */

import { t } from "../core/i18n.js?v=30";

export const $ = (selector) => document.querySelector(selector);

/** Escape a value for safe interpolation into HTML. */
export const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

/** (Re)render Lucide icons after injecting HTML with data-lucide. */
export function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

/* One small toast at a time, ever, in the lower-right corner:
   icon + short text, no close button, gone on its own in 2.5s.
   A new message replaces the current toast in place (message
   swaps, timer restarts, gentle pulse) instead of stacking. */
let toastEl = null;
let toastTimer = null;
const TOAST_MS = 2500;

function dismissToast() {
  if (!toastEl) return;
  const el = toastEl;
  toastEl = null;
  clearTimeout(toastTimer);
  el.classList.add("toast-hide");
  setTimeout(() => el.remove(), 260);
}

export function toast(message) {
  const container = $("#toastContainer");
  if (!container) return;
  if (toastEl && toastEl.isConnected) {
    // Replace in place — still exactly one toast in the DOM.
    toastEl.querySelector(".toast-msg").textContent = message;
    toastEl.classList.remove("toast-pulse");
    void toastEl.offsetWidth;
    toastEl.classList.add("toast-pulse");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(dismissToast, TOAST_MS);
    return;
  }
  const el = document.createElement("div");
  el.className = "proof-toast";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.innerHTML = `<span class="toast-icon" aria-hidden="true"><i data-lucide="check"></i></span>
    <span class="toast-msg">${esc(message)}</span>`;
  container.replaceChildren(el); // belt and braces: never two toasts
  toastEl = el;
  refreshIcons();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(dismissToast, TOAST_MS);
}

/** Copy text to the clipboard, with a legacy fallback. */
export async function copyText(text, message) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
  }
  toast(ok ? message : t("copyFailed"));
  return ok;
}

/* ---------- Scroll reveal ----------
   Elements with [data-reveal] fade/rise in as they enter the viewport,
   staggered by their order among siblings. Reduced-motion and no-IO
   visitors get everything immediately. Safe to call after re-renders. */
let revealObserver = null;
export function initReveal(root = document) {
  const els = [...root.querySelectorAll("[data-reveal]:not(.revealed)")];
  if (!els.length) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("revealed"));
    return;
  }
  document.documentElement.classList.add("js-reveal");
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: "60% 0px 25% 0px" });
  }
  els.forEach((el, i) => {
    if (!el.style.getPropertyValue("--reveal-i")) {
      const siblings = el.parentElement
        ? [...el.parentElement.querySelectorAll(":scope > [data-reveal]")] : [el];
      el.style.setProperty("--reveal-i", Math.min(siblings.indexOf(el), 3));
    }
    revealObserver.observe(el);
  });
}

/** Small confetti burst from an element — proof-logged celebration.
    Skipped entirely for reduced-motion visitors. */
export function celebrate(originEl) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = originEl?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
  const colors = ["#7a1f2b", "#c9a227", "#1d3557", "#14532d", "#ffffff"];
  for (let i = 0; i < 26; i++) {
    const p = document.createElement("i");
    p.className = "confetti-bit";
    p.style.background = colors[i % colors.length];
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    document.body.appendChild(p);
    const angle = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 130;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 70;
    p.animate([
      { transform: "translate(-50%,-50%) rotate(0deg)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 150}px)) rotate(${Math.random() * 540 - 270}deg)`, opacity: 0 },
    ], { duration: 850 + Math.random() * 450, easing: "cubic-bezier(.16,1,.3,1)" })
      .onfinish = () => p.remove();
  }
}

/* ---------- Motion helpers (?v=30) ----------
   Count-ups, progress fills, cover entrances. Each animated
   value runs once per session per key, so re-renders (language
   switch, logging a proof) never replay annoyingly. All of it
   is transform/opacity/width-transition and reduced-motion safe. */
export const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const seenCounts = new Set();
const seenBars = new Set();

/** Count up [data-count] numbers inside root when they enter view. */
export function animateCounts(root = document) {
  const els = [...root.querySelectorAll("[data-count]:not([data-count-done])")];
  if (!els.length) return;
  const run = (el) => {
    el.dataset.countDone = "1";
    const target = Number(el.dataset.count) || 0;
    const suffix = el.dataset.countSuffix || "";
    const key = el.dataset.countKey || `${target}${suffix}`;
    if (reducedMotion() || seenCounts.has(key) || target === 0) {
      el.textContent = `${target}${suffix}`;
      seenCounts.add(key);
      return;
    }
    seenCounts.add(key);
    const duration = 950;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(2, -10 * p); // ease-out expo
      el.textContent = `${Math.round(target * (p === 1 ? 1 : eased))}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
    };
    el.textContent = `0${suffix}`;
    requestAnimationFrame(tick);
  };
  if (reducedMotion() || !("IntersectionObserver" in window)) {
    els.forEach(run);
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } });
  }, { threshold: 0, rootMargin: "0px 0px 20% 0px" });
  els.forEach((el) => io.observe(el));
}

/** Fill [data-fill] progress bars from 0 with a light sweep. */
export function animateBars(root = document) {
  root.querySelectorAll("[data-fill]:not([data-fill-done])").forEach((el) => {
    el.dataset.fillDone = "1";
    const pct = Math.max(0, Math.min(100, Number(el.dataset.fill) || 0));
    const key = el.dataset.barKey || `bar-${pct}`;
    if (reducedMotion() || seenBars.has(key)) {
      el.style.width = `${pct}%`;
      seenBars.add(key);
      return;
    }
    seenBars.add(key);
    el.style.width = "0%";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.width = `${pct}%`;
      el.classList.add("bar-sweep");
    }));
  });
}

let coverObserver = null;
/** Stagger covers in as they enter the viewport (once per render). */
export function initCoverEntrance(root = document) {
  const books = [...root.querySelectorAll(".book:not(.in)")];
  if (!books.length) return;
  if (reducedMotion() || !("IntersectionObserver" in window)) {
    books.forEach((b) => b.classList.add("in"));
    return;
  }
  document.documentElement.classList.add("js-anim");
  if (!coverObserver) {
    coverObserver = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          coverObserver.unobserve(e.target);
        }
      });
    // Reveal ~half a viewport before arrival so fast scrolling
    // never meets a blank/invisible cover.
    }, { threshold: 0, rootMargin: "60% 0px 45% 0px" });
  }
  books.forEach((b) => coverObserver.observe(b));
}

/** One-shot pop on an element (save button, badge, toast icon). */
export function popEl(el) {
  if (!el || reducedMotion()) return;
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
  setTimeout(() => el.classList.remove("pop"), 500);
}

/** Header shadow/brand settle after scrolling a little. */
export function initHeaderScroll() {
  let ticking = false;
  const sync = () => {
    document.body.classList.toggle("scrolled", window.scrollY > 24);
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(sync); }
  }, { passive: true });
  sync();
}
