/* ============================================================
   proofuni · components/covers.js
   Evidence-constellation cover art (v2, Michael-approved sample).
   Every track is an evidence file: 12 proof nodes form a unique
   constellation map seeded deterministically from the slug, so
   each of the 50 covers is different and never changes between
   loads. Logged proofs light their node gold and fill the route
   segment to the next lit node. Zero image files — pure SVG.
   ============================================================ */

/* Palette rotation alternates dark / light covers. Assignment uses
   a stride of 3 over the track number, so horizontal neighbours
   always differ in both palette and light/dark. */
const PALETTES = [
  { name: "navy",    bg: "#16283f", ink: "#f3ecdd", accent: "#e8b64c" },
  { name: "cream",   bg: "#f4ecd9", ink: "#23201a", accent: "#7a1f2b" },
  { name: "burg",    bg: "#5e1620", ink: "#f6e9dc", accent: "#e8b64c" },
  { name: "mustard", bg: "#e3a81c", ink: "#2a1e08", accent: "#5e1620" },
  { name: "teal",    bg: "#0f3d3a", ink: "#e9f2e4", accent: "#f0c75e" },
  { name: "paper",   bg: "#eef0e6", ink: "#1d2a24", accent: "#0f5a52" },
  { name: "plum",    bg: "#3c2340", ink: "#f2e7f0", accent: "#e8b64c" },
  { name: "peach",   bg: "#f0c9a8", ink: "#33200f", accent: "#8a3b12" },
];

export function paletteFor(career) {
  const vol = Number(career.vol) || 1;
  return PALETTES[((vol - 1) * 3) % PALETTES.length];
}

/** Inline CSS variables for a cover / drawer plate. Derived tints
    use color-mix in CSS, so only bg/ink/accent travel inline. */
export function coverStyle(career) {
  const p = paletteFor(career);
  return `--ev-bg:${p.bg};--ev-ink:${p.ink};--ev-accent:${p.accent}`;
}

function hash(s) {
  let h = 2166136261;
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The 12 node positions for a slug (viewBox 0 0 100 56).
    Jittered 4x3 cells visited in a seeded shuffled order — that
    visiting order is what makes each map unique. */
export function constellationPoints(slug) {
  const r = rng(hash(slug));
  const cells = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) cells.push([x, y]);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.map(([cx, cy]) => [
    +(10 + cx * 27 + (r() * 13 - 6.5)).toFixed(1),
    +(9 + cy * 19 + (r() * 11 - 5.5)).toFixed(1),
  ]);
}

/** Constellation SVG. `done` is the array of logged month indexes
    (0-11); those nodes light gold. Colours come from the --ev-*
    variables via covers.css classes. */
export function constellationSVG(career, done = [], { wide = false } = {}) {
  const doneSet = new Set(done);
  const raw = constellationPoints(career.slug);
  const pts = wide ? raw.map(([x, y]) => [+(x * 1.6).toFixed(1), y]) : raw;
  const next = pts.findIndex((_, i) => !doneSet.has(i));
  const r = rng(hash(career.slug + ":cross"));
  let s = `<svg class="ev-map" viewBox="0 0 ${wide ? 160 : 100} 56" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">`;
  for (let i = 0; i < 3; i++) {
    const a = pts[Math.floor(r() * 12)], b = pts[Math.floor(r() * 12)];
    if (a !== b) s += `<line class="ev-cross" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  }
  s += `<polyline class="ev-route" points="${pts.map((p) => p.join(",")).join(" ")}"/>`;
  for (let i = 0; i < 11; i++) {
    if (doneSet.has(i) && doneSet.has(i + 1)) {
      s += `<line class="ev-route-lit" x1="${pts[i][0]}" y1="${pts[i][1]}" x2="${pts[i + 1][0]}" y2="${pts[i + 1][1]}"/>`;
    }
  }
  pts.forEach((p, i) => {
    const on = doneSet.has(i);
    if (on) s += `<circle class="ev-halo" cx="${p[0]}" cy="${p[1]}" r="5.6"/>`;
    if (i === next) s += `<circle class="ev-next-ring" cx="${p[0]}" cy="${p[1]}" r="5.2"/>`;
    s += `<circle class="ev-node${on ? " on" : ""}" cx="${p[0]}" cy="${p[1]}" r="${on ? 2.9 : 2.1}"/>`;
    s += `<text class="ev-node-label" x="${p[0] + 3.8}" y="${p[1] - 3}">${String(i + 1).padStart(2, "0")}</text>`;
  });
  return s + "</svg>";
}

/** Receipt-stub barcode, seeded per slug. */
export function barcodeHTML(slug) {
  const r = rng(hash(slug + "bar"));
  let s = `<span class="ev-bars" aria-hidden="true">`;
  for (let i = 0; i < 14; i++) s += `<i style="width:${1 + Math.floor(r() * 3)}px"></i>`;
  return s + "</span>";
}
