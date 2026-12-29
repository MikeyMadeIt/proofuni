/* ============================================================
   proofuni · components/animals.js
   Original filled-silhouette animal illustrations, one per
   category. Bold and recognizable at small cover size: owl,
   bull, fox, peacock. Hand-coded SVG only — no external art
   and nothing copied from zerouni. Silhouette = currentColor.
   ============================================================ */

const DETAIL = 'fill="none" stroke="rgba(24,17,14,.62)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const DARK = 'fill="#241a16"';
const SHADE = 'fill="rgba(24,17,14,.16)"';

const ANIMALS = {
  technology: `
    <path fill="currentColor" d="M34 15l15 15q11-6 22 0l15-15 4 25q7 18-1 36-8 19-29 20T31 76q-8-18-1-36Z"/>
    <path ${SHADE} d="M35 52q11 13 9 34-12-9-13-25Z"/>
    <path ${SHADE} d="M85 52q-11 13-9 34 12-9 13-25Z"/>
    <circle cx="48" cy="49" r="13" fill="rgba(24,17,14,.09)"/>
    <circle cx="72" cy="49" r="13" fill="rgba(24,17,14,.09)"/>
    <circle cx="48" cy="49" r="13" ${DETAIL}/>
    <circle cx="72" cy="49" r="13" ${DETAIL}/>
    <circle cx="48" cy="49" r="5" ${DARK}/><circle cx="72" cy="49" r="5" ${DARK}/>
    <circle cx="46.5" cy="47.5" r="1.5" fill="#fff"/><circle cx="70.5" cy="47.5" r="1.5" fill="#fff"/>
    <path d="M54 61h12l-6 8Z" ${DARK}/>
    <path d="M45 78q7 6 15 6t15-6M49 87q5 4 11 4t11-4" ${DETAIL}/>
    <path d="M49 96v5M43 101h12M71 96v5M65 101h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
  finance: `
    <path fill="currentColor" d="M43 36C24 38 10 27 7 8c17 1 32 10 42 23Z"/>
    <path fill="currentColor" d="M77 36c19 2 33-9 36-28-17 1-32 10-42 23Z"/>
    <path fill="currentColor" d="M36 43 14 38q-2 14 10 19l14-5Z"/>
    <path fill="currentColor" d="m84 43 22-5q2 14-10 19l-14-5Z"/>
    <path fill="currentColor" d="M38 27q22-11 44 0l5 27q-2 24-13 36-7 8-14 8t-14-8Q35 78 33 54Z"/>
    <path d="M44 32q6-8 11-1 5-9 10 0 5-7 11 1" ${DETAIL}/>
    <circle cx="47" cy="55" r="4" ${DARK}/><circle cx="73" cy="55" r="4" ${DARK}/>
    <ellipse cx="60" cy="79" rx="18" ry="13" fill="rgba(24,17,14,.15)"/>
    <ellipse cx="52" cy="79" rx="3.5" ry="5" ${DARK}/>
    <ellipse cx="68" cy="79" rx="3.5" ry="5" ${DARK}/>
    <circle cx="60" cy="97" r="6" fill="none" stroke="currentColor" stroke-width="3"/>`,
  business: `
    <path fill="currentColor" d="M27 6l27 25-20 10Z"/>
    <path fill="currentColor" d="m93 6-27 25 20 10Z"/>
    <path d="M35 19l13 13-10 5Z" ${DARK}/>
    <path d="m85 19-13 13 10 5Z" ${DARK}/>
    <path fill="currentColor" d="M30 35q14-9 30-9t30 9q4 21-7 38L60 99 37 73Q26 56 30 35Z"/>
    <path fill="rgba(255,255,255,.38)" d="M35 58q11 14 25 16-14 4-24-5Z"/>
    <path fill="rgba(255,255,255,.38)" d="m85 58q-11 14-25 16 14 4 24-5Z"/>
    <path d="M39 51q8-5 14 0M81 51q-8-5-14 0" ${DETAIL}/>
    <circle cx="47" cy="58" r="4" ${DARK}/><circle cx="73" cy="58" r="4" ${DARK}/>
    <path d="M50 82q10 6 20 0l-10 12Z" ${DARK}/>`,
  creative: `
    <g fill="currentColor" stroke="rgba(24,17,14,.28)" stroke-width="1.6">
      <ellipse cx="60" cy="39" rx="10" ry="32" transform="rotate(-52 60 88)"/>
      <ellipse cx="60" cy="36" rx="10" ry="34" transform="rotate(-26 60 88)"/>
      <ellipse cx="60" cy="34" rx="10" ry="35"/>
      <ellipse cx="60" cy="36" rx="10" ry="34" transform="rotate(26 60 88)"/>
      <ellipse cx="60" cy="39" rx="10" ry="32" transform="rotate(52 60 88)"/>
    </g>
    <g>
      <circle cx="25" cy="52" r="7" fill="rgba(24,17,14,.22)"/><circle cx="25" cy="52" r="3" ${DARK}/>
      <circle cx="39" cy="31" r="7" fill="rgba(24,17,14,.22)"/><circle cx="39" cy="31" r="3" ${DARK}/>
      <circle cx="60" cy="22" r="7" fill="rgba(24,17,14,.22)"/><circle cx="60" cy="22" r="3" ${DARK}/>
      <circle cx="81" cy="31" r="7" fill="rgba(24,17,14,.22)"/><circle cx="81" cy="31" r="3" ${DARK}/>
      <circle cx="95" cy="52" r="7" fill="rgba(24,17,14,.22)"/><circle cx="95" cy="52" r="3" ${DARK}/>
    </g>
    <path fill="currentColor" stroke="rgba(24,17,14,.28)" stroke-width="1.6" d="M49 57q-4 25 11 43 15-17 11-43-2-14-11-15t-11 15Z"/>
    <path ${SHADE} d="M52 70q9 12 8 27-10-9-11-21Z"/>
    <circle cx="60" cy="45" r="11" fill="currentColor" stroke="rgba(24,17,14,.28)" stroke-width="1.6"/>
    <path d="M54 37l-5-10M60 35V23M66 37l5-10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="49" cy="25" r="3.5" fill="currentColor"/><circle cx="60" cy="20" r="3.5" fill="currentColor"/><circle cx="71" cy="25" r="3.5" fill="currentColor"/>
    <circle cx="56" cy="44" r="2.4" ${DARK}/><circle cx="64" cy="44" r="2.4" ${DARK}/>
    <path d="M55 51h10l-5 7Z" ${DARK}/>`,
};

export function animalSVG(category) {
  const art = ANIMALS[category] || ANIMALS.technology;
  return `<svg class="cover-animal" viewBox="0 0 120 104" role="img" aria-label="${category} animal illustration">${art}</svg>`;
}
