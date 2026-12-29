/* ============================================================
   proofuni · components/animals.js
   Original line-art animal motifs, one per category, drawn in
   an engraved-plate spirit (fine strokes + hatch arcs) for the
   book covers. Hand-coded SVG paths — no external art, no
   copied illustrations. Stroke inherits currentColor.
   ============================================================ */

const hatch = `
  <g fill="none" stroke-width="1" opacity=".45">
    <path d="M14 88a52 52 0 0 1 92 0"/><path d="M22 88a44 44 0 0 1 76 0"/>
    <path d="M30 88a36 36 0 0 1 60 0"/>
  </g>`;

const ANIMALS = {
  /* Technology — the owl: watchful, nocturnal, wise. */
  technology: `
    ${hatch}
    <path d="M38 30l6 10M82 30l-6 10"/>
    <path d="M60 24c16 0 26 12 26 30 0 20-12 34-26 34S34 74 34 54c0-18 10-30 26-30Z"/>
    <circle cx="49" cy="52" r="8.5"/><circle cx="71" cy="52" r="8.5"/>
    <circle cx="49" cy="52" r="2.6" fill="currentColor" stroke="none"/>
    <circle cx="71" cy="52" r="2.6" fill="currentColor" stroke="none"/>
    <path d="M56 63h8l-4 6Z"/>
    <path d="M42 72c5 5 11 7 18 7s13-2 18-7M46 80c4 3 9 5 14 5s10-2 14-5"/>
    <path d="M50 90v5M70 90v5M45 95h10M65 95h10"/>`,
  /* Finance — the bull. */
  finance: `
    ${hatch}
    <path d="M30 26c-8 2-13 9-13 17 6-1 12-4 16-9M90 26c8 2 13 9 13 17-6-1-12-4-16-9"/>
    <path d="M38 34c6-5 14-7 22-7s16 2 22 7c3 14 1 30-6 42-4 7-9 10-16 10s-12-3-16-10c-7-12-9-28-6-42Z"/>
    <path d="M38 40c7 4 14 6 22 6s15-2 22-6"/>
    <circle cx="48" cy="56" r="2.6" fill="currentColor" stroke="none"/>
    <circle cx="72" cy="56" r="2.6" fill="currentColor" stroke="none"/>
    <path d="M48 76c4-3 8-4 12-4s8 1 12 4"/>
    <circle cx="53" cy="79" r="2.2"/><circle cx="67" cy="79" r="2.2"/>
    <circle cx="60" cy="92" r="5"/>`,
  /* Business — the fox: sharp, adaptive. */
  business: `
    ${hatch}
    <path d="M34 22l16 14M86 22L70 36"/>
    <path d="M34 22c-2 18 2 34 10 46l16 20 16-20c8-12 12-28 10-46l-14 12c-8-4-16-4-24 0Z"/>
    <path d="M40 58c6 8 13 12 20 12s14-4 20-12"/>
    <path d="M44 50l7 3M76 50l-7 3"/>
    <circle cx="49" cy="57" r="2.4" fill="currentColor" stroke="none"/>
    <circle cx="71" cy="57" r="2.4" fill="currentColor" stroke="none"/>
    <path d="M55 82h10l-5 7Z" fill="currentColor" stroke="none"/>`,
  /* Creative — the peacock: display and craft. */
  creative: `
    <g fill="none" stroke-width="1.2">
      <path d="M60 86L24 40M60 86L36 26M60 86V20M60 86l24-60M60 86l36-46"/>
    </g>
    <g fill="none">
      <circle cx="24" cy="38" r="6"/><circle cx="36" cy="24" r="6"/><circle cx="60" cy="17" r="6"/>
      <circle cx="84" cy="24" r="6"/><circle cx="96" cy="38" r="6"/>
    </g>
    <g fill="currentColor" stroke="none">
      <circle cx="24" cy="38" r="2"/><circle cx="36" cy="24" r="2"/><circle cx="60" cy="17" r="2"/>
      <circle cx="84" cy="24" r="2"/><circle cx="96" cy="38" r="2"/>
    </g>
    <path d="M60 44c7 0 11 6 11 14 0 12-5 24-11 32-6-8-11-20-11-32 0-8 4-14 11-14Z"/>
    <path d="M54 40l-3-7M60 39V31M66 40l3-7"/>
    <circle cx="56" cy="56" r="2" fill="currentColor" stroke="none"/>
    <circle cx="64" cy="56" r="2" fill="currentColor" stroke="none"/>
    <path d="M57 63h6l-3 5Z"/>`,
};

/** Inline SVG motif for a category, sized by CSS (.cover-animal). */
export function animalSVG(category) {
  const art = ANIMALS[category] || ANIMALS.technology;
  return `<svg class="cover-animal" viewBox="0 0 120 104" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;
}
