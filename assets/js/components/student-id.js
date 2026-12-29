/* ============================================================
   proofuni · components/student-id.js
   Student ID generator: canvas card, PNG download, share on X.
   Persists under proofuni_student_id (unchanged key).
   ============================================================ */

import { LS } from "../core/state.js?v=7";
import { $ } from "../utils/ui.js?v=7";
import { createCustomSelect } from "../utils/custom-select.js?v=7";

let careers = [];
let majorSelect = null;

function load() {
  try { return JSON.parse(localStorage.getItem(LS.studentId)) || {}; } catch { return {}; }
}

function persist() {
  const data = { name: $("#idName").value, handle: $("#idHandle").value, major: majorSelect?.getValue() ?? "" };
  try { localStorage.setItem(LS.studentId, JSON.stringify(data)); } catch { /* private mode */ }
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
  const ink = "#000000", paper = "#ffffff", accent = "#7a1f2b", soft = "#5c564c";
  const majorColor = career.color || accent;

  // Card body: white notebook page, black frame, spiral holes down the
  // left, major-color elastic band on the right — same object language
  // as the track notebooks.
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
  // faint dot grid
  ctx.fillStyle = "rgba(0,0,0,.07)";
  for (let x = 72; x < W - 40; x += 34)
    for (let y = 44; y < H - 30; y += 34) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.strokeRect(20, 20, W - 40, H - 40);
  // spiral holes
  for (let y = 58; y < H - 40; y += 52) {
    ctx.beginPath(); ctx.arc(46, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = paper; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // elastic band
  ctx.fillStyle = majorColor; ctx.fillRect(W - 64, 20, 16, H - 40);

  const L = 96; // left text margin, clear of the spiral
  // Wordmark + label row.
  ctx.fillStyle = ink;
  ctx.font = "800 52px Poppins, Arial, sans-serif";
  ctx.fillText("proof", L, 112);
  const proofW = ctx.measureText("proof").width;
  ctx.fillStyle = accent;
  ctx.fillText("uni", L + proofW, 112);
  ctx.font = "600 22px 'JetBrains Mono', monospace";
  ctx.fillStyle = soft; ctx.textAlign = "right";
  ctx.fillText("STUDENT ID", W - 104, 108);
  ctx.textAlign = "left";
  ctx.strokeStyle = ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(L, 140); ctx.lineTo(W - 104, 140); ctx.stroke();

  const label = (text, x, y) => {
    ctx.font = "600 20px 'JetBrains Mono', monospace";
    ctx.fillStyle = accent;
    ctx.fillText(text, x, y);
  };
  label("NAME", L, 206);
  ctx.fillStyle = ink;
  ctx.font = "700 56px Poppins, Arial, sans-serif";
  ctx.fillText((name || "Your Name").slice(0, 24), L, 268);

  label("MAJOR — TRACK " + String(career.vol || 1).padStart(2, "0"), L, 340);
  ctx.fillStyle = ink;
  ctx.font = "700 42px Poppins, Arial, sans-serif";
  ctx.fillText((career.title || "Self-Learner").slice(0, 30), L, 394);

  ctx.font = "500 26px Poppins, Arial, sans-serif";
  ctx.fillStyle = soft;
  ctx.fillText(handle ? (handle.startsWith("@") ? handle : "@" + handle) : "12 months \u00b7 proof every month", L, 452);

  // Proof stamp: rotated double-ring seal, like a logged proof.
  ctx.save();
  ctx.translate(W - 216, 330);
  ctx.rotate(-0.14);
  ctx.beginPath(); ctx.arc(0, 0, 98, 0, Math.PI * 2);
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = accent; ctx.textAlign = "center";
  ctx.font = "800 34px Poppins, Arial, sans-serif";
  ctx.fillText("12", 0, -14);
  ctx.font = "600 14px 'JetBrains Mono', monospace";
  ctx.fillText("MONTHS", 0, 14);
  ctx.fillText("PROOF EVERY", 0, 38);
  ctx.fillText("MONTH", 0, 60);
  ctx.restore();
  ctx.textAlign = "left";

  // Footer: student number, issued/class, barcode proof ticks.
  ctx.strokeStyle = ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(L, 528); ctx.lineTo(W - 104, 528); ctx.stroke();
  ctx.font = "600 23px 'JetBrains Mono', monospace";
  ctx.fillStyle = ink;
  ctx.fillText(studentNo(name || "student", major || ""), L, 586);
  ctx.textAlign = "right";
  ctx.fillText("CLASS OF " + (new Date().getFullYear() + 1), W - 104, 586);
  ctx.textAlign = "left";
  ctx.font = "500 19px 'JetBrains Mono', monospace";
  ctx.fillStyle = soft;
  ctx.fillText("NOT AN OFFICIAL CREDENTIAL", L, 622);
  ctx.fillStyle = ink;
  let bx = W / 2 - 70;
  for (let i = 0; i < 24; i++) { const w = (i * 7) % 3 + 1.5; ctx.fillRect(bx, 548, w, 38); bx += w + 4.5; }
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
    ariaLabel: "Major",
    onChange: draw,
  });
  // Full-width trigger inside the form column.
  $("#idMajor").style.display = "block";
  $("#idMajor .custom-select-btn").style.width = "100%";
  $("#idMajor .custom-select-btn").style.justifyContent = "space-between";
  $("#idMajor .custom-select-btn").style.borderRadius = "var(--radius-sm)";

  ["idName", "idHandle"].forEach((id) =>
    document.getElementById(id).addEventListener("input", draw));

  const modalEl = $("#studentIdModal");
  const modal = new window.bootstrap.Modal(modalEl);
  $("#openStudentId").addEventListener("click", () => { draw(); modal.show(); });
  modalEl.addEventListener("shown.bs.modal", draw);
  if (document.fonts?.ready) document.fonts.ready.then(draw);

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
