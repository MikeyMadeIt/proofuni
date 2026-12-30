import { ImageResponse } from "@vercel/og";

export const config = { runtime: "edge" };

/* proofuni OG image — 1200x630, generated at the edge.
   No JSX (static site, no build step): elements are plain
   { type, props } objects, which Satori renders directly.
   Design: evidence constellation — the same system as the
   covers. Right side is an evidence file card whose 12 nodes
   light gold along the route; left is the promise + stats. */

const BURGUNDY = "#7a1f2b";
const NAVY = "#16283f";
const CREAM = "#f3ecdd";
const GOLD = "#e8b64c";
const INK = "#111111";
const MUTED = "#5c564c";

function h(type, style, children) {
  return { type, props: { style, children } };
}

/* Straight segment between two points (rotated div). */
function segment(a, b, color, width, opacity = 1) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return h("div", {
    display: "flex",
    position: "absolute",
    left: (a[0] + b[0]) / 2 - len / 2,
    top: (a[1] + b[1]) / 2 - width / 2,
    width: len,
    height: width,
    borderRadius: width,
    backgroundColor: color,
    opacity,
    transform: `rotate(${angle}deg)`,
  });
}

function dot(p, r, color) {
  return h("div", {
    display: "flex",
    position: "absolute",
    left: p[0] - r,
    top: p[1] - r,
    width: r * 2,
    height: r * 2,
    borderRadius: 999,
    backgroundColor: color,
  });
}

/* Mini constellation mark beside the wordmark (favicon motif). */
function mark(size) {
  const pts = [[8, 30], [20, 14], [32, 24], [44, 10], [54, 20]];
  const scaled = pts.map(([x, y]) => [(x / 62) * size, (y / 40) * size * 0.72]);
  const kids = [];
  for (let i = 0; i < scaled.length - 1; i++) {
    kids.push(segment(scaled[i], scaled[i + 1], i < 2 ? GOLD : BURGUNDY, 3.4, i < 2 ? 1 : 0.55));
  }
  scaled.forEach((p, i) => kids.push(dot(p, i < 3 ? 4.6 : 3.8, i < 3 ? GOLD : BURGUNDY)));
  return h("div", { display: "flex", position: "relative", width: size, height: size * 0.72, flexShrink: 0 }, kids);
}

/* The evidence file card: 12 numbered nodes, first five lit. */
function evidenceCard() {
  const W = 392, H = 468;
  const pts = [
    [52, 300], [96, 214], [150, 262], [196, 168], [248, 224], [300, 140],
    [344, 196], [318, 282], [262, 330], [196, 306], [140, 356], [76, 386],
  ];
  const LIT = 5;
  const kids = [
    /* ledger grid */
    ...Array.from({ length: 7 }, (_, i) =>
      h("div", { display: "flex", position: "absolute", left: 0, top: 64 + i * 56, width: W, height: 1, backgroundColor: "rgba(243,236,221,0.09)" })),
    ...Array.from({ length: 6 }, (_, i) =>
      h("div", { display: "flex", position: "absolute", left: 56 + i * 56, top: 0, width: 1, height: H, backgroundColor: "rgba(243,236,221,0.09)" })),
    /* ghost file number */
    h("div", {
      display: "flex", position: "absolute", right: 6, top: 34,
      fontSize: 150, fontWeight: 700, color: "rgba(243,236,221,0.10)", lineHeight: 1,
    }, "01"),
    /* header */
    h("div", {
      display: "flex", position: "absolute", left: 28, top: 24,
      fontSize: 16, fontWeight: 700, letterSpacing: 3, color: GOLD,
    }, "EVIDENCE FILE · NO. 01/50"),
    h("div", {
      display: "flex", position: "absolute", left: 28, top: 52,
      fontSize: 15, fontWeight: 500, letterSpacing: 2, color: "rgba(243,236,221,0.72)",
    }, "12 BRIEFS · 12 NODES TO LIGHT"),
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    kids.push(segment(pts[i], pts[i + 1], CREAM, 2.6, 0.5));
  }
  for (let i = 0; i < LIT - 1; i++) {
    kids.push(segment(pts[i], pts[i + 1], GOLD, 3.6));
  }
  /* dashed ring on next node */
  kids.push(h("div", {
    display: "flex", position: "absolute",
    left: pts[LIT][0] - 17, top: pts[LIT][1] - 17, width: 34, height: 34,
    borderRadius: 999, border: `2.5px dashed ${GOLD}`,
  }));
  pts.forEach((p, i) => {
    if (i < LIT) kids.push(dot(p, 13, "rgba(232,182,76,0.28)"));
    kids.push(dot(p, i < LIT ? 8 : 6, i <= LIT ? GOLD : CREAM));
    kids.push(h("div", {
      display: "flex", position: "absolute", left: p[0] + 11, top: p[1] - 16,
      fontSize: 13, fontWeight: 700, color: "rgba(243,236,221,0.75)",
    }, String(i + 1).padStart(2, "0")));
  });
  /* receipt stub */
  kids.push(h("div", {
    display: "flex", position: "absolute", left: 0, bottom: 0, width: W, height: 46,
    borderTop: "2px dashed rgba(243,236,221,0.35)",
    alignItems: "center", justifyContent: "space-between",
    padding: "0 28px", boxSizing: "border-box",
  }, [
    h("div", { display: "flex", flexDirection: "row", gap: 4, alignItems: "center" },
      [3, 1.6, 4.4, 2, 1.6, 3.4, 2.4, 1.6, 4, 2].map((w) =>
        h("div", { display: "flex", width: w, height: 20, backgroundColor: CREAM, opacity: 0.85 }))),
    h("div", { display: "flex", fontSize: 15, fontWeight: 700, letterSpacing: 2, color: CREAM },
      "PROOFUNI · 5/12 LIT"),
  ]));

  return h("div", {
    display: "flex", position: "relative", width: W, height: H, flexShrink: 0,
    backgroundColor: NAVY, borderRadius: 26, overflow: "hidden",
    boxShadow: "0 24px 48px rgba(22,40,63,0.28)",
  }, kids);
}

let fontCache = null;
async function loadFonts() {
  if (!fontCache) {
    fontCache = (async () => {
      try {
        const base = "https://github.com/google/fonts/raw/main/ofl/poppins/";
        const [bold, medium] = await Promise.all([
          fetch(base + "Poppins-Bold.ttf").then((r) => {
            if (!r.ok) throw new Error("font " + r.status);
            return r.arrayBuffer();
          }),
          fetch(base + "Poppins-Medium.ttf").then((r) => {
            if (!r.ok) throw new Error("font " + r.status);
            return r.arrayBuffer();
          }),
        ]);
        return [
          { name: "Poppins", data: bold, weight: 700, style: "normal" },
          { name: "Poppins", data: medium, weight: 500, style: "normal" },
        ];
      } catch (e) {
        return undefined; // fall back to @vercel/og default font
      }
    })();
  }
  return fontCache;
}

export default async function handler() {
  const fonts = await loadFonts();

  const stat = (num, label) =>
    h("div", { display: "flex", flexDirection: "column", gap: 2 }, [
      h("div", { display: "flex", fontSize: 40, fontWeight: 700, color: INK, lineHeight: 1 }, num),
      h("div", { display: "flex", fontSize: 15, fontWeight: 700, letterSpacing: 2.4, color: MUTED }, label),
    ]);

  const crop = (style) => h("div", { display: "flex", position: "absolute", width: 34, height: 34, ...style });
  const cropBorder = "3px solid rgba(122,31,43,0.4)";

  const element = h(
    "div",
    {
      display: "flex",
      flexDirection: "column",
      position: "relative",
      width: 1200,
      height: 630,
      boxSizing: "border-box",
      backgroundColor: "#ffffff",
      padding: "50px 68px 46px",
      fontFamily: "Poppins",
    },
    [
      crop({ left: 26, top: 26, borderTop: cropBorder, borderLeft: cropBorder }),
      crop({ right: 26, top: 26, borderTop: cropBorder, borderRight: cropBorder }),
      crop({ right: 26, bottom: 26, borderBottom: cropBorder, borderRight: cropBorder }),
      crop({ left: 26, bottom: 26, borderBottom: cropBorder, borderLeft: cropBorder }),

      /* header: constellation mark + wordmark + pill */
      h("div", {
        display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between",
      }, [
        h("div", { display: "flex", flexDirection: "row", alignItems: "center", gap: 18 }, [
          mark(64),
          h("div", { display: "flex", fontSize: 40, fontWeight: 700, color: INK, letterSpacing: -1 }, [
            "proof",
            h("span", { display: "flex", color: BURGUNDY }, "uni"),
          ]),
        ]),
        h("div", {
          display: "flex", border: "2px solid rgba(0,0,0,0.14)", borderRadius: 999,
          padding: "10px 22px", fontSize: 18, fontWeight: 700, letterSpacing: 3, color: MUTED,
        }, "FREE · NO ACCOUNT"),
      ]),

      /* middle: promise + evidence card */
      h("div", {
        display: "flex", flexDirection: "row", alignItems: "center",
        justifyContent: "space-between", marginTop: 30,
      }, [
        h("div", { display: "flex", flexDirection: "column", width: 612 }, [
          h("div", {
            display: "flex", fontSize: 17, fontWeight: 700, letterSpacing: 3.4, color: BURGUNDY, marginBottom: 18,
          }, "A YEAR OF PROOF"),
          h("div", { display: "flex", fontSize: 68, fontWeight: 700, lineHeight: 1.07, letterSpacing: -2, color: INK },
            "Don't just learn it."),
          h("div", { display: "flex", fontSize: 68, fontWeight: 700, lineHeight: 1.07, letterSpacing: -2, color: BURGUNDY },
            "Prove it, monthly."),
          h("div", {
            display: "flex", marginTop: 24, fontSize: 26, fontWeight: 500, lineHeight: 1.38, color: MUTED, width: 580,
          }, "Twelve lit nodes later, you don't have notes — you have a portfolio anyone can check."),
          h("div", {
            display: "flex", flexDirection: "row", gap: 52, marginTop: 38,
            borderTop: "2px solid rgba(0,0,0,0.1)", paddingTop: 24,
          }, [
            stat("50", "EVIDENCE FILES"),
            stat("600", "PROOF BRIEFS"),
            stat("12", "NODES PER FILE"),
          ]),
        ]),
        evidenceCard(),
      ]),
    ]
  );

  return new ImageResponse(element, {
    width: 1200,
    height: 630,
    fonts,
    headers: {
      "cache-control":
        "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}
