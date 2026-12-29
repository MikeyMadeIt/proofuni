/* ============================================================
   proofuni · components/student-id.js
   Student ID generator: canvas card, PNG download, share on X.
   Persists under proofuni_student_id (unchanged key).
   ============================================================ */

import { LS } from "../core/state.js?v=4";
import { $ } from "../utils/ui.js?v=4";
import { createCustomSelect } from "../utils/custom-select.js?v=4";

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
  const ink = "#16130f", paper = "#ffffff", accent = "#7a1f2b", soft = "#6b6255", line = "#e6e2d9";

  // Card body: clean white, hairline frame, major-color top rule.
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = career.color || ink; ctx.fillRect(0, 0, W, 14);
  ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.strokeRect(28, 28, W - 56, H - 56);

  // Wordmark + label row.
  ctx.fillStyle = ink;
  ctx.font = "800 54px Poppins, Arial, sans-serif";
  ctx.fillText("proof", 72, 122);
  const proofW = ctx.measureText("proof").width;
  ctx.fillStyle = accent;
  ctx.fillText("uni", 72 + proofW, 122);
  ctx.font = "600 23px 'JetBrains Mono', monospace";
  ctx.fillStyle = soft; ctx.textAlign = "right";
  ctx.fillText("STUDENT ID", W - 72, 118);
  ctx.textAlign = "left";
  ctx.strokeStyle = line; ctx.beginPath(); ctx.moveTo(72, 152); ctx.lineTo(W - 72, 152); ctx.stroke();

  const label = (text, x, y) => {
    ctx.font = "600 21px 'JetBrains Mono', monospace";
    ctx.fillStyle = accent;
    ctx.fillText(text, x, y);
  };
  label("NAME", 72, 222);
  ctx.fillStyle = ink;
  ctx.font = "700 58px Poppins, Arial, sans-serif";
  ctx.fillText((name || "Your Name").slice(0, 24), 72, 288);

  label("MAJOR", 72, 368);
  ctx.fillStyle = ink;
  ctx.font = "700 44px Poppins, Arial, sans-serif";
  ctx.fillText((career.title || "Self-Learner").slice(0, 30), 72, 426);

  ctx.font = "500 27px Poppins, Arial, sans-serif";
  ctx.fillStyle = soft;
  ctx.fillText(handle ? (handle.startsWith("@") ? handle : "@" + handle) : "12 months \u00b7 proof every month", 72, 492);

  // Seal: double ring with the motto, no letter badge.
  ctx.beginPath(); ctx.arc(W - 196, 356, 96, 0, Math.PI * 2);
  ctx.strokeStyle = accent; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(W - 196, 356, 80, 0, Math.PI * 2);
  ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = accent; ctx.textAlign = "center";
  ctx.font = "800 30px Poppins, Arial, sans-serif";
  ctx.fillText("12", W - 196, 348);
  ctx.font = "600 13px 'JetBrains Mono', monospace";
  ctx.fillText("MONTHS", W - 196, 376);
  ctx.fillText("PROOF EVERY MONTH", W - 196, 402);
  ctx.textAlign = "left";

  // Footer row: student number, class, barcode-ish proof ticks.
  ctx.strokeStyle = line; ctx.beginPath(); ctx.moveTo(72, 548); ctx.lineTo(W - 72, 548); ctx.stroke();
  ctx.font = "600 24px 'JetBrains Mono', monospace";
  ctx.fillStyle = ink;
  ctx.fillText(studentNo(name || "student", major || ""), 72, 602);
  ctx.textAlign = "right";
  ctx.fillText("CLASS OF " + (new Date().getFullYear() + 1), W - 72, 602);
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  let bx = W / 2 - 90;
  for (let i = 0; i < 28; i++) { const w = (i * 7) % 3 + 1.5; ctx.fillRect(bx, 566, w, 40); bx += w + 4.5; }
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
