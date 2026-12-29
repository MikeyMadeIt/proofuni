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

/** Small confirmation toast (Bootstrap Toast, graceful fallback). */
export function toast(message) {
  const el = document.createElement("div");
  el.className = "toast align-items-center";
  el.setAttribute("role", "status");
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(message)}</div>
    <button type="button" class="toast-close" data-bs-dismiss="toast" aria-label="Close"><i data-lucide="x"></i></button></div>`;
  $("#toastContainer").appendChild(el);
  refreshIcons();
  if (!window.bootstrap) {
    setTimeout(() => el.remove(), 3200);
    return;
  }
  const instance = new window.bootstrap.Toast(el, { delay: 3200 });
  el.addEventListener("hidden.bs.toast", () => el.remove());
  instance.show();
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
