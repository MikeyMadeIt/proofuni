"use strict";
/* proofuni Student ID generator — canvas card, PNG download, share on X. */
window.ProofuniStudentId = (() => {
  const LS_KEY = "proofuni_student_id";
  let careers = [];
  const $ = (s) => document.querySelector(s);

  function load() {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
  }
  function persist() {
    const data = { name: $("#idName").value, handle: $("#idHandle").value, major: $("#idMajor").value };
    try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch {}
    return data;
  }
  function studentNo(name, major) {
    let h = 0; const s = (name + "|" + major).toLowerCase();
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return "PU-" + String(100000 + (h % 900000));
  }

  function draw() {
    const canvas = $("#idCanvas"); if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { name, handle, major } = persist();
    const career = careers.find((c) => c.slug === major) || careers[0] || {};
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = "#f7f2e9"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#1a1714"; ctx.lineWidth = 6; ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.lineWidth = 1.5; ctx.strokeRect(42, 42, W - 84, H - 84);
    // color band
    ctx.fillStyle = career.color || "#1a1714"; ctx.fillRect(42, 42, W - 84, 128);
    ctx.fillStyle = "#f7f2e9";
    ctx.font = "900 64px 'Playfair Display', Georgia, serif";
    ctx.fillText("proofuni", 76, 128);
    ctx.font = "600 24px 'JetBrains Mono', monospace";
    ctx.fillText("STUDENT ID", W - 300, 122);
    // body
    ctx.fillStyle = "#1a1714";
    ctx.font = "600 22px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#b8862f"; ctx.fillText("NAME", 76, 248);
    ctx.fillStyle = "#1a1714";
    ctx.font = "700 58px 'Playfair Display', Georgia, serif";
    ctx.fillText((name || "Your Name").slice(0, 26), 76, 312);
    ctx.font = "600 22px 'JetBrains Mono', monospace"; ctx.fillStyle = "#b8862f";
    ctx.fillText("MAJOR", 76, 392);
    ctx.fillStyle = "#1a1714";
    ctx.font = "700 44px 'Playfair Display', Georgia, serif";
    ctx.fillText(career.title || "Self-Learner", 76, 448);
    ctx.font = "400 28px Inter, sans-serif"; ctx.fillStyle = "#4a4238";
    ctx.fillText(handle ? (handle.startsWith("@") ? handle : "@" + handle) : "12 months · proof every month", 76, 512);
    ctx.font = "600 24px 'JetBrains Mono', monospace"; ctx.fillStyle = "#1a1714";
    ctx.fillText(studentNo(name || "student", major || ""), 76, 596);
    ctx.textAlign = "right";
    ctx.fillText("CLASS OF " + (new Date().getFullYear() + 1), W - 76, 596);
    ctx.textAlign = "left";
    // seal
    ctx.beginPath(); ctx.arc(W - 190, 360, 92, 0, Math.PI * 2);
    ctx.strokeStyle = "#b8862f"; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(W - 190, 360, 76, 0, Math.PI * 2);
    ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#b8862f"; ctx.textAlign = "center";
    ctx.font = "900 54px 'Playfair Display', Georgia, serif";
    ctx.fillText("p", W - 190, 366);
    ctx.font = "600 17px 'JetBrains Mono', monospace";
    ctx.fillText("PROOF · EVERY · MONTH", W - 190, 402);
    ctx.textAlign = "left";
  }

  function init(allCareers) {
    careers = allCareers;
    const select = $("#idMajor");
    select.innerHTML = careers.map((c) =>
      `<option value="${c.slug}">${c.title}</option>`).join("");
    const saved = load();
    if (saved.name) $("#idName").value = saved.name;
    if (saved.handle) $("#idHandle").value = saved.handle;
    if (saved.major && careers.some((c) => c.slug === saved.major)) select.value = saved.major;
    ["idName", "idHandle", "idMajor"].forEach((id) =>
      document.getElementById(id).addEventListener("input", draw));
    const modalEl = $("#studentIdModal");
    const modal = new bootstrap.Modal(modalEl);
    $("#openStudentId").addEventListener("click", () => { draw(); modal.show(); });
    modalEl.addEventListener("shown.bs.modal", draw);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    $("#idDownload").addEventListener("click", () => {
      draw();
      const a = document.createElement("a");
      a.download = "proofuni-student-id.png";
      a.href = $("#idCanvas").toDataURL("image/png");
      a.click();
    });
    $("#idShare").addEventListener("click", () => {
      const major = (careers.find((c) => c.slug === $("#idMajor").value) || {}).title || "self-learner";
      const text = encodeURIComponent(
        `I just enrolled at proofuni — majoring in ${major}. 50 careers, 12 months, proof every month.`);
      window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank", "noopener");
    });
    draw();
  }
  return { init };
})();
