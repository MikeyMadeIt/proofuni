/* ============================================================
   proofuni · core/data.js
   Career library data: categories, loading, open/soon checks.
   Content lives in assets/data/careers.json.
   ============================================================ */

export const CATEGORIES = [
  { id: "all", label: "All volumes" },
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
  return data.careers || data;
}
