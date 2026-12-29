/* ============================================================
   proofuni · utils/ui.js
   Tiny shared UI helpers: DOM lookup, escaping, icons, toast,
   clipboard.
   ============================================================ */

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

/* One toast at a time, ever: a new message replaces the current
   toast in place (message swaps, timer + progress restart, gentle
   pulse) instead of stacking a second one. */
let toastEl = null;
let toastTimer = null;
const TOAST_MS = 3200;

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
    const bar = toastEl.querySelector(".toast-progress");
    bar.style.animation = "none";
    void bar.offsetWidth; // restart the progress animation
    bar.style.animation = "";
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
    <span class="toast-msg">${esc(message)}</span>
    <button type="button" class="toast-close" aria-label="Close"><i data-lucide="x"></i></button>
    <span class="toast-progress" aria-hidden="true"></span>`;
  el.querySelector(".toast-close").addEventListener("click", dismissToast);
  container.replaceChildren(el); // belt and braces: never two toasts
  toastEl = el;
  refreshIcons();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(dismissToast, TOAST_MS);
}

/** Copy text to the clipboard, with a legacy fallback. */
export async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast(message);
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
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  }
  els.forEach((el, i) => {
    if (!el.style.getPropertyValue("--reveal-i")) {
      const siblings = el.parentElement
        ? [...el.parentElement.querySelectorAll(":scope > [data-reveal]")] : [el];
      el.style.setProperty("--reveal-i", Math.min(siblings.indexOf(el), 6));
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
