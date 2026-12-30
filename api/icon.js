import { ImageResponse } from "@vercel/og";

export const config = { runtime: "edge" };

/* proofuni app icon as PNG, generated at the edge.
   /api/icon?size=512            -> purpose "any"
   /api/icon?size=512&maskable=1 -> extra safe-zone padding
   Sizes are clamped to a small allowlist so the endpoint
   cannot be used as a general image resizer.

   Design: the evidence constellation (same mark as
   assets/img/icon.svg) — burgundy evidence file, cream route,
   gold lit nodes, dashed ring on the next node, crop marks. */

const ALLOWED = [180, 192, 512];
const BG = "#4d121c";
const CREAM = "#f3ecdd";
const GOLD = "#e8b64c";

/* Node map in a 512 unit square (matches icon.svg). */
const NODES = [
  [110, 340], [180, 230], [260, 300], [330, 180],
  [410, 250], [370, 370], [240, 410],
];
const LIT = 3; // first three nodes lit gold, route filled to them

function h(type, style, children) {
  return { type, props: { style, children } };
}

export default async function handler(req) {
  const url = new URL(req.url);
  const requested = parseInt(url.searchParams.get("size") || "512", 10);
  const size = ALLOWED.includes(requested) ? requested : 512;
  const maskable = url.searchParams.get("maskable") === "1";

  /* Map 512-unit coords into the canvas. Maskable shrinks the
     mark into the safe zone; "any" lets it breathe to the edges. */
  const k = (size / 512) * (maskable ? 0.76 : 0.94);
  const X = (u) => size / 2 + (u - 256) * k;
  const S = (u) => u * k;

  const line = (a, b, color, width, opacity = 1) => {
    const dx = X(b[0]) - X(a[0]);
    const dy = X(b[1]) - X(a[1]);
    const len = Math.hypot(dx, dy);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    return h("div", {
      display: "flex",
      position: "absolute",
      left: (X(a[0]) + X(b[0])) / 2 - len / 2,
      top: (X(a[1]) + X(b[1])) / 2 - S(width) / 2,
      width: len,
      height: S(width),
      borderRadius: S(width),
      backgroundColor: color,
      opacity,
      transform: `rotate(${angle}deg)`,
    });
  };

  const node = (p, r, color) =>
    h("div", {
      display: "flex",
      position: "absolute",
      left: X(p[0]) - S(r),
      top: X(p[1]) - S(r),
      width: S(r * 2),
      height: S(r * 2),
      borderRadius: 999,
      backgroundColor: color,
    });

  const crop = (left, top, borders) =>
    h("div", {
      display: "flex",
      position: "absolute",
      left: X(left),
      top: X(top),
      width: S(56),
      height: S(56),
      ...borders,
    });
  const cropBorder = `${Math.max(2, S(10))}px solid rgba(243,236,221,0.45)`;

  const children = [
    crop(52, 52, { borderTop: cropBorder, borderLeft: cropBorder }),
    crop(404, 52, { borderTop: cropBorder, borderRight: cropBorder }),
    crop(404, 404, { borderBottom: cropBorder, borderRight: cropBorder }),
    crop(52, 404, { borderBottom: cropBorder, borderLeft: cropBorder }),
  ];
  for (let i = 0; i < NODES.length - 1; i++) {
    children.push(line(NODES[i], NODES[i + 1], CREAM, 13, 0.65));
  }
  for (let i = 0; i < LIT - 1; i++) {
    children.push(line(NODES[i], NODES[i + 1], GOLD, 15));
  }
  /* Dashed ring on the next node. */
  children.push(
    h("div", {
      display: "flex",
      position: "absolute",
      left: X(NODES[LIT][0]) - S(46),
      top: X(NODES[LIT][1]) - S(46),
      width: S(92),
      height: S(92),
      borderRadius: 999,
      border: `${Math.max(2, S(9))}px dashed ${GOLD}`,
    })
  );
  NODES.forEach((p, i) => {
    children.push(node(p, i < LIT ? 27 : i === LIT ? 23 : 21, i <= LIT ? GOLD : CREAM));
  });

  const element = h(
    "div",
    {
      display: "flex",
      position: "relative",
      width: "100%",
      height: "100%",
      backgroundColor: BG,
    },
    children
  );

  return new ImageResponse(element, {
    width: size,
    height: size,
    headers: {
      "cache-control":
        "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}
