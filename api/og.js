import { ImageResponse } from "@vercel/og";

export const config = { runtime: "edge" };

/* proofuni OG image — 1200x630, generated at the edge.
   No JSX (static site, no build step): elements are plain
   { type, props } objects, which Satori renders directly. */

const BURGUNDY = "#7a1f2b";
const BURGUNDY_DARK = "#4d121c";
const INK = "#111111";
const MUTED = "#5c564c";

const CATEGORIES = [
  { label: "TECHNOLOGY", front: "#2a5a8a", back: "#1d3557" },
  { label: "FINANCE", front: "#1e7a45", back: "#14532d" },
  { label: "BUSINESS", front: "#8a5a2b", back: "#5b3a1e" },
  { label: "CREATIVE", front: "#9c2b3f", back: "#6d1f2c" },
];

function h(type, style, children) {
  return { type, props: { style, children } };
}

/* Folder motif matching the site covers: darker back panel peeking
   above a slanted-tab front panel. */
function folder(front, back, width, height, label) {
  const tabW = Math.round(width * 0.42);
  const tabH = Math.round(height * 0.16);
  return h(
    "div",
    {
      display: "flex",
      position: "relative",
      flexShrink: 0,
      width,
      height,
    },
    [
      h("div", {
        display: "flex",
        position: "absolute",
        top: 0,
        left: Math.round(width * 0.06),
        width: Math.round(width * 0.88),
        height: Math.round(height * 0.92),
        backgroundColor: back,
        borderRadius: Math.round(width * 0.07),
      }),
      h("div", {
        display: "flex",
        position: "absolute",
        top: tabH,
        left: 0,
        width: tabW,
        height: tabH + 6,
        backgroundColor: front,
        borderTopLeftRadius: Math.round(width * 0.06),
        borderTopRightRadius: Math.round(width * 0.1),
      }),
      h(
        "div",
        {
          display: "flex",
          position: "absolute",
          top: tabH * 2,
          left: 0,
          width,
          height: height - tabH * 2,
          backgroundColor: front,
          borderRadius: Math.round(width * 0.07),
          boxSizing: "border-box",
          alignItems: "flex-end",
          padding: Math.round(width * 0.09),
        },
        label
          ? h(
              "div",
              {
                display: "flex",
                color: "#ffffff",
                fontSize: Math.round(width * 0.105),
                fontWeight: 700,
                letterSpacing: 2,
              },
              label
            )
          : []
      ),
    ]
  );
}

let fontCache = null;
async function loadFonts() {
  if (!fontCache) {
    fontCache = (async () => {
      try {
        const base =
          "https://github.com/google/fonts/raw/main/ofl/poppins/";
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

  const ticks = Array.from({ length: 12 }, (_, i) =>
    h("div", {
      display: "flex",
      width: 40,
      height: 12,
      borderRadius: 6,
      backgroundColor: i === 11 ? "#c9a227" : BURGUNDY,
      opacity: 0.35 + (i / 11) * 0.65,
    })
  );

  const folderRows = [0, 1].map((row) =>
    h(
      "div",
      { display: "flex", flexDirection: "row", gap: 22 },
      CATEGORIES.slice(row * 2, row * 2 + 2).map((c) =>
        folder(c.front, c.back, 162, 128, c.label)
      )
    )
  );

  const element = h(
    "div",
    {
      display: "flex",
      flexDirection: "column",
      width: 1200,
      height: 630,
      boxSizing: "border-box",
      backgroundColor: "#ffffff",
      padding: "56px 72px 52px",
      fontFamily: "Poppins",
    },
    [
      /* header: mini folder + wordmark + pill */
      h(
        "div",
        {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },
        [
          h(
            "div",
            { display: "flex", flexDirection: "row", alignItems: "center", gap: 16 },
            [
              folder(BURGUNDY, BURGUNDY_DARK, 58, 46, null),
              h(
                "div",
                {
                  display: "flex",
                  fontSize: 40,
                  fontWeight: 700,
                  color: INK,
                  letterSpacing: -1,
                },
                [
                  "proof",
                  h("span", { display: "flex", color: BURGUNDY }, "uni"),
                ]
              ),
            ]
          ),
          h(
            "div",
            {
              display: "flex",
              border: "2px solid rgba(0,0,0,0.14)",
              borderRadius: 999,
              padding: "10px 22px",
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: 3,
              color: MUTED,
            },
            "FREE · NO ACCOUNT"
          ),
        ]
      ),

      /* middle: headline + category folders */
      h(
        "div",
        {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 44,
        },
        [
          h(
            "div",
            { display: "flex", flexDirection: "column", width: 650 },
            [
              h(
                "div",
                {
                  display: "flex",
                  fontSize: 70,
                  fontWeight: 700,
                  lineHeight: 1.08,
                  letterSpacing: -2,
                  color: INK,
                },
                "Don't just learn it."
              ),
              h(
                "div",
                {
                  display: "flex",
                  fontSize: 70,
                  fontWeight: 700,
                  lineHeight: 1.08,
                  letterSpacing: -2,
                  color: BURGUNDY,
                },
                "Prove it, monthly."
              ),
              h(
                "div",
                {
                  display: "flex",
                  marginTop: 28,
                  fontSize: 29,
                  fontWeight: 500,
                  color: MUTED,
                },
                "50 careers. 12 months. Proof every month."
              ),
            ]
          ),
          h(
            "div",
            { display: "flex", flexDirection: "column", gap: 22 },
            folderRows
          ),
        ]
      ),

      /* bottom: 12 proof ticks */
      h(
        "div",
        {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: "auto",
        },
        [
          h(
            "div",
            { display: "flex", flexDirection: "row", gap: 10 },
            ticks
          ),
          h(
            "div",
            {
              display: "flex",
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: 3,
              color: MUTED,
            },
            "MONTH 1–12"
          ),
        ]
      ),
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
