import { ImageResponse } from "@vercel/og";

export const config = { runtime: "edge" };

/* proofuni app icon as PNG, generated at the edge.
   /api/icon?size=512            -> purpose "any"
   /api/icon?size=512&maskable=1 -> extra safe-zone padding
   Sizes are clamped to a small allowlist so the endpoint
   cannot be used as a general image resizer. */

const ALLOWED = [180, 192, 512];

function h(type, style, children) {
  return { type, props: { style, children } };
}

let fontCache = null;
async function loadFont() {
  if (!fontCache) {
    fontCache = (async () => {
      try {
        const res = await fetch(
          "https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Bold.ttf"
        );
        if (!res.ok) throw new Error("font " + res.status);
        return [
          {
            name: "Poppins",
            data: await res.arrayBuffer(),
            weight: 700,
            style: "normal",
          },
        ];
      } catch (e) {
        return undefined;
      }
    })();
  }
  return fontCache;
}

export default async function handler(req) {
  const url = new URL(req.url);
  const requested = parseInt(url.searchParams.get("size") || "512", 10);
  const size = ALLOWED.includes(requested) ? requested : 512;
  const maskable = url.searchParams.get("maskable") === "1";

  /* Folder occupies ~78% for "any", ~62% inside the maskable safe zone. */
  const folderW = Math.round(size * (maskable ? 0.62 : 0.78));
  const folderH = Math.round(folderW * 0.8);
  const tabW = Math.round(folderW * 0.42);
  const tabH = Math.round(folderH * 0.16);
  const radius = Math.round(folderW * 0.07);

  const element = h(
    "div",
    {
      display: "flex",
      width: "100%",
      height: "100%",
      backgroundColor: "#ffffff",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "Poppins",
    },
    h(
      "div",
      { display: "flex", position: "relative", width: folderW, height: folderH },
      [
        h("div", {
          display: "flex",
          position: "absolute",
          top: 0,
          left: Math.round(folderW * 0.06),
          width: Math.round(folderW * 0.88),
          height: Math.round(folderH * 0.92),
          backgroundColor: "#4d121c",
          borderRadius: radius,
        }),
        h("div", {
          display: "flex",
          position: "absolute",
          top: tabH,
          left: 0,
          width: tabW,
          height: tabH + Math.round(size * 0.012),
          backgroundColor: "#7a1f2b",
          borderTopLeftRadius: Math.round(folderW * 0.06),
          borderTopRightRadius: Math.round(folderW * 0.1),
        }),
        h(
          "div",
          {
            display: "flex",
            position: "absolute",
            top: tabH * 2,
            left: 0,
            width: folderW,
            height: folderH - tabH * 2,
            backgroundColor: "#7a1f2b",
            borderRadius: radius,
            alignItems: "center",
            justifyContent: "center",
          },
          h(
            "div",
            {
              display: "flex",
              color: "#ffffff",
              fontSize: Math.round(folderH * 0.52),
              fontWeight: 700,
              lineHeight: 1,
              marginTop: -Math.round(folderH * 0.08),
            },
            "p"
          )
        ),
      ]
    )
  );

  return new ImageResponse(element, {
    width: size,
    height: size,
    fonts: await loadFont(),
    headers: {
      "cache-control":
        "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}
