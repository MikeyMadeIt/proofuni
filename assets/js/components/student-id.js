/* ============================================================
   proofuni · components/student-id.js
   Student ID generator: canvas card, PNG download, share on X.
   Persists under proofuni_student_id (unchanged key).
   ============================================================ */

import { LS } from "../core/state.js?v=3";
import { $ } from "../utils/ui.js?v=3";
import { createCustomSelect } from "../utils/custom-select.js?v=3";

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
  const ink = "#1b1712", paper = "#fdfaf4", amber = "#c77400", soft = "#5c5347";

  // Card body (always light — it is a printable/shareable card).
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.lineWidth = 1.5; ctx.strokeRect(42, 42, W - 84, H - 84);

  // Header band in the major's cover color.
  ctx.fillStyle = career.color || ink; ctx.fillRect(42, 42, W - 84, 128);
  ctx.fillStyle = "#fdf8ec";
  ctx.font = "800 62px Poppins, Arial, sans-serif";
  ctx.fillText("proofuni", 76, 130);
  ctx.font = "600 24px 'JetBrains Mono', monospace";
  ctx.fillText("STUDENT ID", W - 300, 124);

  // Fields.
  const label = (text, y) => {
    ctx.font = "600 22px 'JetBrains Mono', monospace";
    ctx.fillStyle = amber;
    ctx.fillText(text, 76, y);
  };
  label("NAME", 248);
  ctx.fillStyle = ink;
  ctx.font = "700 56px Poppins, Arial, sans-serif";
  ctx.fillText((name || "Your Name").slice(0, 26), 76, 314);

  label("MAJOR", 394);
  ctx.fillStyle = ink;
  ctx.font = "700 44px Poppins, Arial, sans-serif";
  ctx.fillText(career.title || "Self-Learner", 76, 450);

  ctx.font = "500 28px Poppins, Arial, sans-serif";
  ctx.fillStyle = soft;
  ctx.fillText(handle ? (handle.startsWith("@") ? handle : "@" + handle) : "12 months · proof every month", 76, 514);

  ctx.font = "600 24px 'JetBrains Mono', monospace";
  ctx.fillStyle = ink;
  ctx.fillText(studentNo(name || "student", major || ""), 76, 598);
  ctx.textAlign = "right";
  ctx.fillText("CLASS OF " + (new Date().getFullYear() + 1), W - 76, 598);
  ctx.textAlign = "left";

  // Seal.
  ctx.beginPath(); ctx.arc(W - 190, 362, 92, 0, Math.PI * 2);
  ctx.strokeStyle = "#f5b93f"; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(W - 190, 362, 76, 0, Math.PI * 2);
  ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = amber; ctx.textAlign = "center";
  ctx.font = "800 56px Poppins, Arial, sans-serif";
  ctx.fillText("p", W - 190, 372);
  ctx.font = "600 17px 'JetBrains Mono', monospace";
  ctx.fillText("PROOF · EVERY · MONTH", W - 190, 406);
  ctx.textAlign = "left";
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
