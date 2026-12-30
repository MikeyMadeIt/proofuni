/* ============================================================
   proofuni · components/student-id.js
   Student ID generator: canvas card, PNG download, share on X.
   Persists under proofuni_student_id (unchanged key).
   ============================================================ */

import { LS, doneMonths } from "../core/state.js?v=32";
import { paletteFor, constellationPoints } from "./covers.js?v=32";
import { $, toast } from "../utils/ui.js?v=32";
import { createCustomSelect } from "../utils/custom-select.js?v=32";
import { t } from "../core/i18n.js?v=32";

let careers = [];
let majorSelect = null;
/* Don't write proofuni_student_id on first load — only once the user
   actually interacts, so a data reset stays truly empty. */
let interacted = false;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS.studentId));
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return {
      name: typeof raw.name === "string" ? raw.name : "",
      handle: typeof raw.handle === "string" ? raw.handle : "",
      major: typeof raw.major === "string" ? raw.major : "",
    };
  } catch { return {}; }
}

function persist() {
  const data = { name: $("#idName").value, handle: $("#idHandle").value, major: majorSelect?.getValue() ?? "" };
  if (interacted) {
    try { localStorage.setItem(LS.studentId, JSON.stringify(data)); } catch { /* private mode */ }
  }
  return data;
}

/** Deterministic student number from name + major. */
function studentNo(name, major) {
  let hash = 0;
  const seed = (name + "|" + major).toLowerCase();
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return "PU-" + String(100000 + (hash % 900000));
}

function draw() {
  const canvas = $("#idCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const { name, handle, major } = persist();
  const career = careers.find((c) => c.slug === major) || careers[0] || {};
  const W = canvas.width, H = canvas.height;
  const ink = "#111111", paper = "#ffffff", accent = "#7a1f2b", soft = "#6b655b";
  const majorColor = career.color || accent;
  const mono = (px, w = 600) => `${w} ${px}px 'JetBrains Mono', monospace`;
  const sans = (px, w = 700) => `${w} ${px}px Poppins, Arial, sans-serif`;
  const fit = (text, weight, size, maxWidth) => {
    let px = size; ctx.font = sans(px, weight);
    while (px > 18 && ctx.measureText(text).width > maxWidth) { px -= 2; ctx.font = sans(px, weight); }
    return text;
  };
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  // Paper + ledger grid
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(0,0,0,.045)"; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 42) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // Frame
  ctx.strokeStyle = "rgba(0,0,0,.30)"; ctx.lineWidth = 2.5; ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = "rgba(122,31,43,.35)"; ctx.lineWidth = 1; ctx.strokeRect(30, 30, W - 60, H - 60);

  // Proof spine: track-color rail with 12 brief segments (left edge)
  ctx.fillStyle = majorColor; ctx.fillRect(18, 18, 54, H - 36);
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(60, 18, 12, H - 36);
  for (let i = 0; i < 12; i++) {
    const y = 92 + i * 41;
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.beginPath(); ctx.arc(45, y + 5, 6, 0, Math.PI * 2); ctx.fill();
  }

  // Folder tab (top, slanted) in major color
  ctx.fillStyle = majorColor;
  ctx.beginPath();
  ctx.moveTo(72, 18); ctx.lineTo(430, 18); ctx.lineTo(478, 58); ctx.lineTo(72, 58); ctx.closePath(); ctx.fill();
  ctx.font = mono(19); ctx.fillStyle = "#ffffff";
  ctx.fillText(`EVIDENCE FILE ${String(career.vol || 1).padStart(2, "0")} · STUDENT ID`, 104, 45);

  const L = 118, R = W - 76;
  // Wordmark + year
  ctx.font = sans(54, 800); ctx.fillStyle = ink; ctx.fillText("proof", L, 148);
  const pw = ctx.measureText("proof").width;
  ctx.fillStyle = accent; ctx.fillText("uni", L + pw, 148);
  ctx.font = mono(20); ctx.fillStyle = soft; ctx.textAlign = "right";
  ctx.fillText(`CLASS OF ${new Date().getFullYear() + 1}`, R, 142); ctx.textAlign = "left";
  ctx.strokeStyle = "rgba(0,0,0,.16)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(L, 172); ctx.lineTo(R, 172); ctx.stroke();
  ctx.fillStyle = accent; ctx.fillRect(L, 170, 120, 4);

  const label = (text, y) => { ctx.font = mono(19); ctx.fillStyle = accent; ctx.fillText(text, L, y); };
  label("STUDENT", 228);
  ctx.fillStyle = ink;
  ctx.fillText(fit(name || "Your Name", 800, 62, 640), L, 292);
  label(`MAJOR — EVIDENCE FILE ${String(career.vol || 1).padStart(2, "0")}`, 356);
  ctx.fillStyle = ink;
  ctx.fillText(fit(career.title || "Self-Learner", 700, 44, 640), L, 408);
  ctx.font = sans(27, 500); ctx.fillStyle = soft;
  ctx.fillText(fit(handle ? (handle.startsWith("@") ? handle : "@" + handle)
    : "12 nodes · proof every month", 500, 27, 640), L, 458);

  // Evidence panel: this file's constellation, lit nodes gold.
  const pal = paletteFor(career);
  const done = new Set(doneMonths(career.slug));
  const PX = 806, PY = 196, PW = 318, PH = 300;
  ctx.fillStyle = pal.bg; rr(PX, PY, PW, PH, 22); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.10)"; ctx.lineWidth = 1;
  for (let gx = PX + 42; gx < PX + PW; gx += 42) { ctx.beginPath(); ctx.moveTo(gx, PY + 8); ctx.lineTo(gx, PY + PH - 8); ctx.stroke(); }
  for (let gy = PY + 42; gy < PY + PH; gy += 42) { ctx.beginPath(); ctx.moveTo(PX + 8, gy); ctx.lineTo(PX + PW - 8, gy); ctx.stroke(); }
  ctx.font = mono(15); ctx.fillStyle = pal.accent;
  ctx.fillText(`NO. ${String(career.vol || 1).padStart(2, "0")}/50 · ${done.size}/12 LIT`, PX + 24, PY + 36);
  const pts = constellationPoints(career.slug || "proofuni").map(([x, y]) => [
    PX + 26 + (x / 100) * (PW - 52), PY + 58 + (y / 56) * (PH - 118)]);
  ctx.strokeStyle = pal.ink; ctx.globalAlpha = .5; ctx.lineWidth = 2.2;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 11; i++) {
    if (done.has(i) && done.has(i + 1)) {
      ctx.strokeStyle = "#e8b64c"; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke();
    }
  }
  const next = pts.findIndex((_, i) => !done.has(i));
  pts.forEach(([x, y], i) => {
    if (done.has(i)) { ctx.fillStyle = "rgba(232,182,76,.30)"; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); }
    if (i === next) {
      ctx.strokeStyle = "#e8b64c"; ctx.lineWidth = 2.2; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = done.has(i) || i === next ? "#e8b64c" : pal.ink;
    ctx.beginPath(); ctx.arc(x, y, done.has(i) ? 7.5 : 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = mono(12); ctx.fillStyle = pal.ink; ctx.globalAlpha = .75;
    ctx.fillText(String(i + 1).padStart(2, "0"), x + 10, y - 8); ctx.globalAlpha = 1;
  });
  // Receipt stub under the panel
  ctx.strokeStyle = pal.ink; ctx.globalAlpha = .4; ctx.setLineDash([6, 6]); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(PX + 14, PY + PH - 44); ctx.lineTo(PX + PW - 14, PY + PH - 44); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  ctx.font = mono(15); ctx.fillStyle = pal.ink;
  ctx.fillText(`PROOFUNI · ${done.size}/12 LIT`, PX + 72, PY + PH - 16);
  // Seal overlapping the panel corner
  ctx.save(); ctx.translate(PX + 6, PY + PH - 6); ctx.rotate(-0.12);
  ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = accent; ctx.textAlign = "center";
  ctx.font = sans(28, 800); ctx.fillText("12", 0, 2);
  ctx.font = mono(11); ctx.fillText("NODES", 0, 24);
  ctx.restore(); ctx.textAlign = "left";

  // Footer ledger strip: number, ticks, barcode, note
  ctx.strokeStyle = "rgba(0,0,0,.16)";
  ctx.beginPath(); ctx.moveTo(L, 522); ctx.lineTo(R, 522); ctx.stroke();
  ctx.font = mono(24); ctx.fillStyle = ink;
  ctx.fillText(studentNo(name || "student", major || ""), L, 578);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = done.has(i) ? "#d9a521" : "rgba(0,0,0,.18)";
    ctx.beginPath(); ctx.arc(L + 8 + i * 30, 600, done.has(i) ? 7 : 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = mono(17, 500); ctx.fillStyle = soft;
  ctx.fillText("NOT AN OFFICIAL CREDENTIAL · PROOFUNI.VERCEL.APP", L, 640);
  ctx.fillStyle = ink;
  let bx = W - 300;
  for (let i = 0; i < 30; i++) { const w = (i * 7) % 3 + 1.6; ctx.fillRect(bx, 548, w, 52); bx += w + 5; }
}

export function initStudentId(allCareers) {
  careers = allCareers;
  const saved = load();
  if (saved.name) $("#idName").value = saved.name;
  if (saved.handle) $("#idHandle").value = saved.handle;

  // Custom dropdown instead of a native <select>.
  majorSelect = createCustomSelect($("#idMajor"), {
    options: careers.map((c) => ({ value: c.slug, label: c.title })),
    value: saved.major && careers.some((c) => c.slug === saved.major) ? saved.major : careers[0]?.slug,
    align: "left",
    ariaLabel: t("idMajor"),
    onChange: () => { interacted = true; draw(); },
  });
  // Full-width trigger inside the form column.
  $("#idMajor").style.display = "block";
  $("#idMajor .custom-select-btn").style.width = "100%";
  $("#idMajor .custom-select-btn").style.justifyContent = "space-between";
  $("#idMajor .custom-select-btn").style.borderRadius = "var(--radius-sm)";

  ["idName", "idHandle"].forEach((id) =>
    document.getElementById(id).addEventListener("input", () => { interacted = true; draw(); }));

  const modalEl = $("#studentIdModal");
  const modal = window.bootstrap?.Modal ? new window.bootstrap.Modal(modalEl) : null;
  $("#openStudentId").addEventListener("click", () => {
    if (!modal) { toast(t("idUnavailable")); return; }
    draw(); modal.show();
  });
  modalEl.addEventListener("shown.bs.modal", draw);
  if (document.fonts?.ready) document.fonts.ready.then(() => draw());

  $("#idDownload").addEventListener("click", () => {
    draw();
    const a = document.createElement("a");
    a.download = "proofuni-student-id.png";
    a.href = $("#idCanvas").toDataURL("image/png");
    a.click();
  });

  $("#idShare").addEventListener("click", () => {
    const major = (careers.find((c) => c.slug === majorSelect.getValue()) || {}).title || "self-learner";
    const text = encodeURIComponent(
      `I just enrolled at proofuni — majoring in ${major}. 50 careers, 12 months, proof every month.`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank", "noopener");
  });

  draw();
}
