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

/* ---------- Saved books ---------- */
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

/** Total proofs logged across every book. */
export function totalProofs() {
  return Object.values(getProgress()).reduce((sum, months) => sum + months.length, 0);
}

/** Notify listeners that saved/progress changed so views re-render. */
export function emitChange() {
  document.dispatchEvent(new CustomEvent("proofuni:changed"));
}
