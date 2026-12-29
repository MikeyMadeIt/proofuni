/* ============================================================
   proofuni · core/data.js
   Career library data: categories, loading, open/soon checks.
   Content lives in assets/data/careers.json.
   ============================================================ */

export const CATEGORIES = [
  { id: "all", label: "All tracks" },
  { id: "technology", label: "Technology" },
  { id: "finance", label: "Finance" },
  { id: "business", label: "Business" },
  { id: "creative", label: "Creative" },
];

/** A volume is open only when fully written (12 months present). */
export const isOpen = (career) =>
  career.status === "open" && Array.isArray(career.months) && career.months.length === 12;

export async function loadCareers() {
  const res = await fetch("assets/data/careers.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`careers.json: HTTP ${res.status}`);
  const data = await res.json();
  const careers = data.careers || data;
  if (!Array.isArray(careers) || !careers.length) throw new Error("careers.json: bad shape");
  return careers;
}

/** Lucide icon name for a career (falls back for names the pinned
    Lucide version does not ship, e.g. "handshake"). */
const ICON_FALLBACKS = { handshake: "badge-dollar-sign" };
export const iconFor = (career) => ICON_FALLBACKS[career.icon] || career.icon || "compass";
