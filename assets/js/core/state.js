/* ============================================================
   proofuni · core/state.js
   Shared app state + localStorage persistence.
   Keys are stable — existing users' data must keep working.
   ============================================================ */

export const LS = {
  saved: "proofuni_saved",
  progress: "proofuni_progress",
  studentId: "proofuni_student_id",
  banner: "proofuni_banner_dismissed",
  theme: "proofuni_theme",
  pace: "proofuni_pace",
  last: "proofuni_last",
  proofLinks: "proofuni_proof_links",
  lang: "proofuni_lang",
  reminder: "proofuni_reminder",
};

/** Mutable UI state shared across modules. */
export const state = {
  careers: [],
  query: "",
  category: "all",
  sort: "featured",
  view: "library", // "library" | "saved"
};

function loadJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

/* ---------- Saved tracks ---------- */
export const getSaved = () => loadJSON(LS.saved, []);
export const isSaved = (slug) => getSaved().includes(slug);

/** Toggle a book on the shelf. Returns true if it was removed. */
export function toggleSavedSlug(slug) {
  const saved = getSaved();
  const index = saved.indexOf(slug);
  if (index >= 0) saved.splice(index, 1);
  else saved.push(slug);
  saveJSON(LS.saved, saved);
  return index >= 0;
}

/* ---------- Month progress ---------- */
export const getProgress = () => loadJSON(LS.progress, {});
export const doneMonths = (slug) => getProgress()[slug] || [];

/** Toggle one month complete. Returns true if it was un-completed. */
export function toggleMonthDone(slug, monthIndex) {
  const progress = getProgress();
  const done = progress[slug] || [];
  const index = done.indexOf(monthIndex);
  if (index >= 0) done.splice(index, 1);
  else {
    done.push(monthIndex);
    done.sort((a, b) => a - b);
  }
  progress[slug] = done;
  saveJSON(LS.progress, progress);
  return index >= 0;
}

/** Total proofs logged across every track. */
export function totalProofs() {
  return Object.values(getProgress()).reduce((sum, months) => sum + months.length, 0);
}

/** Notify listeners that saved/progress changed so views re-render. */
export function emitChange() {
  document.dispatchEvent(new CustomEvent("proofuni:changed"));
}

/* ---------- Pace: how fast you run a 12-month track ---------- */
export const PACES = {
  fast:   { label: "Fast track", months: 6,  hours: "~10 hrs/week",
            prompt: "fast — about 10 hours a week, finishing the 12 months in roughly 6 calendar months." },
  steady: { label: "Steady",     months: 12, hours: "~5 hrs/week",
            prompt: "steady — about 5 hours a week, one track-month per calendar month, alongside school or work." },
  relaxed:{ label: "Relaxed",    months: 24, hours: "~2-3 hrs/week",
            prompt: "relaxed — about 2-3 hours a week, spreading the 12 months over roughly 2 years." },
};
export const getPace = () => {
  try { const p = localStorage.getItem(LS.pace); return PACES[p] ? p : "steady"; }
  catch { return "steady"; }
};
export function setPace(pace) {
  try { localStorage.setItem(LS.pace, pace); } catch { /* private mode */ }
}

/* ---------- Last opened track (continue card) ---------- */
export const getLastTrack = () => loadJSON(LS.last, null);
export function setLastTrack(slug) {
  saveJSON(LS.last, { slug, at: Date.now() });
}

/* ---------- Proof links: published artifact URL per track/month ----------
   Shape: { [slug]: { [monthIndex]: "https://…" } }. Separate key so
   existing proofuni_progress data keeps working untouched. Undoing a
   proof keeps its link — the artifact still exists in the world. */
export const getProofLinks = () => {
  const raw = loadJSON(LS.proofLinks, {});
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
};
export const getProofLink = (slug, monthIndex) =>
  getProofLinks()[slug]?.[monthIndex] || "";
export function setProofLink(slug, monthIndex, url) {
  const links = getProofLinks();
  links[slug] = { ...(links[slug] || {}), [monthIndex]: url };
  saveJSON(LS.proofLinks, links);
}
export function removeProofLink(slug, monthIndex) {
  const links = getProofLinks();
  if (links[slug]) {
    delete links[slug][monthIndex];
    if (!Object.keys(links[slug]).length) delete links[slug];
  }
  saveJSON(LS.proofLinks, links);
}
/** Normalize a user-typed proof URL; returns "" when invalid. */
export function normalizeProofUrl(value) {
  let text = String(value || "").trim();
  if (!text) return "";
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;
  try {
    const url = new URL(text);
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) return "";
    return url.href;
  } catch { return ""; }
}
