/* ============================================================
   proofuni · components/extras.js
   Feature batch: completion certificate, weekly reminder
   (.ics + optional browser notification), progress backup
   export/import. All local — no backend, no account.
   ============================================================ */

import { LS, state, doneMonths, getProofLinks, getLastTrack, normalizeProofUrl } from "../core/state.js?v=32";
import { isOpen } from "../core/data.js?v=32";
import { t, getLang } from "../core/i18n.js?v=32";
import { $, esc, refreshIcons, toast } from "../utils/ui.js?v=32";
import { createCustomSelect } from "../utils/custom-select.js?v=32";
import { constellationPoints, paletteFor } from "./covers.js?v=32";

/* ---------- Shared tool modal ---------- */
let toolModal = null;
function showTool(title, bodyHTML, onMount) {
  const modalEl = $("#toolModal");
  if (!modalEl || !window.bootstrap?.Modal) { toast(t("toolUnavailable")); return false; }
  $("#toolModalTitle").textContent = title;
  $("#toolModalBody").innerHTML = bodyHTML;
  refreshIcons();
  toolModal = toolModal || new window.bootstrap.Modal(modalEl);
  onMount?.();
  if (modalEl.classList.contains("show")) return true; // already open: content swapped
  if (document.querySelector(".modal-backdrop")) {
    // Mid hide-transition: Bootstrap ignores show() until hidden fires.
    modalEl.addEventListener("hidden.bs.modal",
      () => toolModal.show(), { once: true });
  } else {
    toolModal.show();
  }
  return true;
}
const hideTool = () => toolModal?.hide();

function downloadBlob(blob, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

/* ============================================================
   Certificate — canvas card at 12/12, Student-ID quality.
   ============================================================ */
export function studentName() {
  try {
    const name = JSON.parse(localStorage.getItem(LS.studentId))?.name;
    return typeof name === "string" ? name : "";
  } catch { return ""; }
}

export function drawCertificate(canvas, career, name) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const ink = "#111111", paper = "#ffffff", accent = "#7a1f2b", soft = "#6b655b", gold = "#b8862b";
  const trackColor = career.color || accent;
  const tl = getLang() === "tl";
  const mono = (px, w = 600) => `${w} ${px}px 'JetBrains Mono', monospace`;
  const sans = (px, w = 700) => `${w} ${px}px Poppins, Arial, sans-serif`;
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const fit = (text, weight, size, maxWidth) => {
    let px = size; ctx.font = sans(px, weight);
    while (px > 18 && ctx.measureText(text).width > maxWidth) { px -= 2; ctx.font = sans(px, weight); }
    return text;
  };
  const center = (text, y) => { ctx.textAlign = "center"; ctx.fillText(text, W / 2, y); ctx.textAlign = "left"; };

  // Paper + ledger grid
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(0,0,0,.04)"; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 42) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // Triple frame: ink, burgundy hairline, corner ticks
  ctx.strokeStyle = "rgba(0,0,0,.38)"; ctx.lineWidth = 3; ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = "rgba(122,31,43,.45)"; ctx.lineWidth = 1.2; ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.fillStyle = accent;
  [[38,38],[W-38,38],[38,H-38],[W-38,H-38]].forEach(([x,y]) => { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI*2); ctx.fill(); });
  // Folder tab + proof spine (track color)
  ctx.fillStyle = trackColor;
  ctx.beginPath(); ctx.moveTo(22, 22); ctx.lineTo(420, 22); ctx.lineTo(468, 62); ctx.lineTo(22, 62); ctx.closePath(); ctx.fill();
  ctx.font = mono(18); ctx.fillStyle = "#ffffff";
  ctx.fillText(`EVIDENCE FILE ${String(career.vol).padStart(2, "0")} · 12/12 LIT`, 52, 48);
  ctx.fillStyle = trackColor; ctx.fillRect(22, 62, 30, H - 84);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = "#e8b64c"; ctx.beginPath(); ctx.arc(37, 114 + i * 52, 6, 0, Math.PI * 2); ctx.fill(); }
  // Track number watermark
  ctx.fillStyle = "rgba(0,0,0,.045)"; ctx.font = sans(400, 800); ctx.textAlign = "right";
  ctx.fillText(String(career.vol).padStart(2, "0"), W - 64, H - 84); ctx.textAlign = "left";

  // Wordmark
  ctx.font = sans(46, 800);
  const pw = ctx.measureText("proof").width, uw = ctx.measureText("uni").width;
  const sx = W / 2 - (pw + uw) / 2;
  ctx.fillStyle = ink; ctx.fillText("proof", sx, 132);
  ctx.fillStyle = accent; ctx.fillText("uni", sx + pw, 132);
  ctx.font = mono(22); ctx.fillStyle = accent;
  center(t("certHeadline").toUpperCase().split("").join("  "), 192);
  // Rule with center diamond
  ctx.strokeStyle = "rgba(0,0,0,.22)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(W/2 - 210, 222); ctx.lineTo(W/2 - 18, 222);
  ctx.moveTo(W/2 + 18, 222); ctx.lineTo(W/2 + 210, 222); ctx.stroke();
  ctx.save(); ctx.translate(W/2, 222); ctx.rotate(Math.PI/4); ctx.fillStyle = gold; ctx.fillRect(-7, -7, 14, 14); ctx.restore();

  ctx.fillStyle = ink;
  center(fit(name || (tl ? "Pangalan mo" : "Your Name"), 800, 68, W - 300), 312);
  ctx.font = sans(27, 500); ctx.fillStyle = soft;
  center(t("certBody"), 362);
  ctx.fillStyle = ink;
  center(fit(career.title, 800, 58, W - 300), 438);
  ctx.font = mono(22); ctx.fillStyle = accent;
  center(t("certProofs").toUpperCase(), 494);
  // Evidence constellation: this file's 12 nodes, all lit gold.
  const pal = paletteFor(career);
  const BX = W / 2 - 262, BY = 508, BW = 524, BH = 118;
  ctx.fillStyle = pal.bg; rr(BX, BY, BW, BH, 18); ctx.fill();
  const pts = constellationPoints(career.slug).map(([x, y]) => [
    BX + 34 + (x / 100) * (BW - 68), BY + 18 + (y / 56) * (BH - 36)]);
  ctx.strokeStyle = pal.ink; ctx.globalAlpha = .45; ctx.lineWidth = 2;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#e8b64c"; ctx.lineWidth = 3;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  pts.forEach(([x, y], i) => {
    ctx.fillStyle = "rgba(232,182,76,.30)";
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e8b64c";
    ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = mono(11); ctx.fillStyle = pal.ink; ctx.globalAlpha = .8;
    ctx.fillText(String(i + 1).padStart(2, "0"), x + 9, y - 7); ctx.globalAlpha = 1;
  });

  const links = Object.keys(getProofLinks()[career.slug] || {}).length;
  const date = new Date().toLocaleDateString(tl ? "fil-PH" : "en-US",
    { year: "numeric", month: "long", day: "numeric" });
  ctx.font = sans(24, 500); ctx.fillStyle = soft;
  center(`${t("certDate", { date })}${links ? ` · ${links}/12 ${tl ? "proof ang naka-link" : "proofs linked"}` : ""}`, 658);

  // Seal with tick ring (gold + burgundy)
  ctx.save(); ctx.translate(W - 215, 658); ctx.rotate(-0.12);
  ctx.strokeStyle = accent; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(0, 0, 98, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = gold; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save(); ctx.rotate(a); ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -74, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = accent; ctx.textAlign = "center";
  ctx.font = sans(40, 800); ctx.fillText("12/12", 0, -4);
  ctx.font = mono(15); ctx.fillText(tl ? "PROOF" : "PROOFS", 0, 24);
  ctx.fillText(tl ? "UMIILAW" : "LIT", 0, 47);
  ctx.restore(); ctx.textAlign = "left";

  // Sign-off + verification footer
  ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(120, 712); ctx.lineTo(400, 712); ctx.stroke();
  ctx.font = sans(25, 700); ctx.fillStyle = ink; ctx.fillText("MikeyMadeIt", 120, 700);
  ctx.font = mono(16, 500); ctx.fillStyle = soft;
  ctx.fillText(tl ? "TAGAPAGTATAG, PROOFUNI" : "FOUNDER, PROOFUNI", 120, 742);
  ctx.font = mono(16, 500); ctx.fillStyle = soft;
  ctx.fillText(t("certNote").toUpperCase(), 120, H - 62);
  ctx.textAlign = "right";
  ctx.fillText("PROOFUNI.VERCEL.APP", W - 76, H - 62);
  ctx.textAlign = "left";
}

export function openCertificate(career) {
  const shown = showTool(t("certTitle"), `
    <label class="form-label" for="certName">${esc(t("certName"))}</label>
    <input id="certName" class="form-control" type="text" maxlength="40"
      placeholder="${esc(t("certNamePlaceholder"))}" value="${esc(studentName())}">
    <canvas id="certCanvas" width="1200" height="850" class="id-canvas cert-canvas mt-3"
      role="img" aria-label="${esc(t("certTitle"))}"></canvas>
    <div class="d-flex gap-2 mt-3 flex-wrap tool-actions">
      <button class="btn btn-ink" id="certDownload" type="button"><i data-lucide="download"></i> ${esc(t("certDownload"))}</button>
      <button class="btn btn-outline-ink" id="certShare" type="button"><i data-lucide="share-2"></i> ${esc(t("certShare"))}</button>
    </div>`, () => {
    const canvas = $("#certCanvas");
    const redraw = () => drawCertificate(canvas, career, $("#certName").value.trim());
    $("#certName").addEventListener("input", redraw);
    if (document.fonts?.ready) document.fonts.ready.then(redraw);
    redraw();
    $("#certDownload").addEventListener("click", () => {
      redraw();
      const a = document.createElement("a");
      a.download = `proofuni-${career.slug}-certificate.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    });
    $("#certShare").addEventListener("click", () => {
      redraw();
      canvas.toBlob(async (blob) => {
        const file = new File([blob], `proofuni-${career.slug}-certificate.png`, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: "proofuni",
              text: `${career.title} — 12 months, 12 proofs. https://proofuni.vercel.app` });
            toast(t("certShared"));
            return;
          } catch (err) {
            if (err?.name === "AbortError") return; // user cancelled — respect it
          }
        }
        downloadBlob(blob, file.name);
        toast(t("certShareFallback"));
      }, "image/png");
    });
  });
  return shown;
}

/** Render a certificate offscreen (grid download/share buttons). */
function certificateCanvas(career) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200; canvas.height = 850;
  drawCertificate(canvas, career, studentName());
  return canvas;
}
export function downloadCertificate(career) {
  const canvas = certificateCanvas(career);
  const finish = () => {
    drawCertificate(canvas, career, studentName());
    const a = document.createElement("a");
    a.download = `proofuni-${career.slug}-certificate.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  };
  if (document.fonts?.ready) document.fonts.ready.then(finish); else finish();
}
export function shareCertificate(career) {
  const canvas = certificateCanvas(career);
  const finish = () => {
    drawCertificate(canvas, career, studentName());
    canvas.toBlob(async (blob) => {
      const file = new File([blob], `proofuni-${career.slug}-certificate.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "proofuni",
            text: `${career.title} — 12 months, 12 proofs. https://proofuni.vercel.app` });
          toast(t("certShared"));
          return;
        } catch (err) {
          if (err?.name === "AbortError") return; // user cancelled — respect it
        }
      }
      downloadBlob(blob, file.name);
      toast(t("certShareFallback"));
    }, "image/png");
  };
  if (document.fonts?.ready) document.fonts.ready.then(finish); else finish();
}

/** Settings danger zone: wipe every proofuni key on this browser. */
export function confirmResetData() {
  showTool(t("resetConfirmTitle"), `
    <p class="muted tool-body-text">${esc(t("resetConfirmBody"))}</p>
    <div class="d-flex gap-2 mt-3 flex-wrap tool-actions">
      <button class="btn btn-ink" id="resetConfirm" type="button"><i data-lucide="trash-2"></i> ${esc(t("resetConfirmBtn"))}</button>
      <button class="btn btn-outline-ink" id="resetCancel" type="button">${esc(t("backupCancel"))}</button>
    </div>`, () => {
    $("#resetCancel").addEventListener("click", hideTool);
    $("#resetConfirm").addEventListener("click", () => {
      for (const key of Object.values(LS)) {
        try { localStorage.removeItem(key); } catch { /* ignore */ }
      }
      try { sessionStorage.setItem("proofuni_reset", "1"); } catch { /* ignore */ }
      location.hash = "";
      location.reload();
    });
  });
}

/* ============================================================
   Weekly reminder — .ics download + optional notifications.
   ============================================================ */
const DAYS = [
  { value: "MO", jsDay: 1, key: "dayMon" },
  { value: "TU", jsDay: 2, key: "dayTue" },
  { value: "WE", jsDay: 3, key: "dayWed" },
  { value: "TH", jsDay: 4, key: "dayThu" },
  { value: "FR", jsDay: 5, key: "dayFri" },
  { value: "SA", jsDay: 6, key: "daySat" },
  { value: "SU", jsDay: 0, key: "daySun" },
];

const icsEscape = (text) => String(text)
  .replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const icsLocal = (d) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
};

/** Next occurrence of weekday+time (today if still ahead, else next week). */
export function nextOccurrence(jsDay, time) {
  const [hours, minutes] = time.split(":").map(Number);
  const start = new Date();
  start.setHours(hours, minutes, 0, 0);
  let add = (jsDay - start.getDay() + 7) % 7;
  if (add === 0 && start <= new Date()) add = 7;
  start.setDate(start.getDate() + add);
  return start;
}

export function buildIcs(career, dayValue, time) {
  const day = DAYS.find((d) => d.value === dayValue) || DAYS[0];
  const start = nextOccurrence(day.jsDay, time);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const done = doneMonths(career.slug);
  const nextIndex = career.months?.findIndex((_, i) => !done.includes(i));
  const nextLine = nextIndex >= 0
    ? `Next proof: Month ${nextIndex + 1} — ${career.months[nextIndex].title}. `
    : "";
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//proofuni//weekly reminder//EN",
    "BEGIN:VEVENT",
    `UID:proofuni-${career.slug}-${day.value}-${time.replace(":", "")}@proofuni.vercel.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsLocal(start)}`,
    `DTEND:${icsLocal(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${day.value}`,
    `SUMMARY:${icsEscape(`proofuni: ${career.title} proof session`)}`,
    `DESCRIPTION:${icsEscape(`${nextLine}One hour on your ${career.title} track. Open proofuni, copy the coach prompt, ship proof. https://proofuni.vercel.app/#${career.slug}`)}`,
    `URL:https://proofuni.vercel.app/#${career.slug}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsEscape(`proofuni: ${career.title} proof session in 15 minutes`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  // RFC 5545: content lines fold at 75 octets (CRLF + one space).
  const fold = (line) => {
    const out = [];
    let rest = line;
    while (new Blob([rest]).size > 75) {
      let cut = 73;
      while (cut > 0 && new Blob([rest.slice(0, cut)]).size > 73) cut--;
      out.push(rest.slice(0, cut));
      rest = " " + rest.slice(cut);
    }
    out.push(rest);
    return out;
  };
  return lines.flatMap(fold).join("\r\n");
}

function loadReminderPref() {
  try {
    const pref = JSON.parse(localStorage.getItem(LS.reminder));
    if (!pref || typeof pref !== "object") return null;
    return {
      slug: typeof pref.slug === "string" ? pref.slug : "",
      day: DAYS.some((d) => d.value === pref.day) ? pref.day : "MO",
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(pref.time) ? pref.time : "19:00",
    };
  } catch { return null; }
}
/* Notification constructor throws on some platforms (Android Chrome
   requires a service worker) — never let it crash the page. */
function notify(body) {
  try { new Notification("proofuni", { body }); return true; }
  catch { return false; }
}
function saveReminderPref(pref) {
  try { localStorage.setItem(LS.reminder, JSON.stringify(pref)); } catch { /* private mode */ }
}

/* Browser notifications only fire while proofuni is open — the
   calendar file is the reliable reminder; this is a bonus. */
let reminderTimer = null;
let lastNotified = "";
export function initReminderWatcher() {
  if (reminderTimer || !("Notification" in window)) return;
  reminderTimer = setInterval(() => {
    const pref = loadReminderPref();
    if (!pref || Notification.permission !== "granted") return;
    const day = DAYS.find((d) => d.value === pref.day);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${now.toDateString()} ${pref.time}`;
    if (day && now.getDay() === day.jsDay &&
        `${pad(now.getHours())}:${pad(now.getMinutes())}` === pref.time &&
        lastNotified !== stamp) {
      lastNotified = stamp;
      const career = state.careers.find((c) => c.slug === pref.slug);
      notify(career ? `${career.title} — time for your weekly proof session.`
        : "Time for your weekly proof session.");
    }
  }, 30000);
}

export function openReminder(preferredSlug) {
  const open = state.careers.filter(isOpen);
  if (!open.length) return;
  const pref = loadReminderPref();
  const initial = open.find((c) => c.slug === preferredSlug)
    || open.find((c) => c.slug === pref?.slug)
    || open.find((c) => c.slug === getLastTrack()?.slug)
    || open[0];
  let trackSelect, daySelect;
  showTool(t("reminderTitle"), `
    <p class="muted tool-body-text">${esc(t("reminderBody"))}</p>
    <label class="form-label" for="reminderTrackBtn">${esc(t("reminderTrack"))}</label>
    <div id="reminderTrack"></div>
    <div class="reminder-row">
      <div>
        <label class="form-label">${esc(t("reminderDay"))}</label>
        <div id="reminderDay"></div>
      </div>
      <div>
        <label class="form-label" for="reminderTime">${esc(t("reminderTime"))}</label>
        <input id="reminderTime" class="form-control reminder-time" type="time" value="${esc(pref?.time || "19:00")}">
      </div>
    </div>
    <div class="d-flex gap-2 mt-3 flex-wrap tool-actions">
      <button class="btn btn-ink" id="reminderDownload" type="button"><i data-lucide="calendar-plus"></i> ${esc(t("reminderDownload"))}</button>
      ${"Notification" in window
        ? `<button class="btn btn-outline-ink" id="reminderNotify" type="button"><i data-lucide="bell"></i> ${esc(t("reminderNotify"))}</button>` : ""}
    </div>
    <p class="muted tool-note">${esc(t("reminderNote"))}</p>`, () => {
    trackSelect = createCustomSelect($("#reminderTrack"), {
      options: open.map((c) => ({ value: c.slug, label: c.title })),
      value: initial.slug, align: "left", ariaLabel: t("reminderTrack"),
    });
    daySelect = createCustomSelect($("#reminderDay"), {
      options: DAYS.map((d) => ({ value: d.value, label: t(d.key) })),
      value: pref?.day || "MO", align: "left", ariaLabel: t("reminderDay"),
    });
    for (const mount of ["#reminderTrack", "#reminderDay"]) {
      const el = $(mount);
      el.style.display = "block";
      const btn = el.querySelector(".custom-select-btn");
      btn.style.width = "100%";
      btn.style.justifyContent = "space-between";
      btn.style.borderRadius = "var(--radius-sm)";
      btn.style.height = "44px";
    }
    const current = () => ({
      career: open.find((c) => c.slug === trackSelect.getValue()) || initial,
      day: daySelect.getValue(),
      time: $("#reminderTime").value || "19:00",
    });
    $("#reminderDownload").addEventListener("click", () => {
      const { career, day, time } = current();
      saveReminderPref({ slug: career.slug, day, time });
      downloadBlob(new Blob([buildIcs(career, day, time)], { type: "text/calendar" }),
        `proofuni-${career.slug}-weekly-reminder.ics`);
      toast(t("reminderDownloaded"));
    });
    $("#reminderNotify")?.addEventListener("click", async () => {
      const { career, day, time } = current();
      saveReminderPref({ slug: career.slug, day, time });
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        initReminderWatcher();
        if (notify(t("reminderNotifyOn"))) toast(t("reminderNotifyOn"));
        else toast(t("reminderNotifyDenied"));
      } else {
        toast(t("reminderNotifyDenied"));
      }
    });
  });
}

/* ============================================================
   Backup export / import — every proofuni key, one JSON file.
   ============================================================ */
const BACKUP_KEYS = Object.values(LS);
const STRING_KEYS = new Set([LS.theme, LS.pace, LS.lang, LS.banner]);

export function collectBackup() {
  const data = {};
  for (const key of BACKUP_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    if (STRING_KEYS.has(key)) { data[key] = raw; continue; }
    try { data[key] = JSON.parse(raw); } catch { /* corrupted: skip, keep export importable */ }
  }
  return { app: "proofuni", version: 1, exportedAt: new Date().toISOString(), data };
}

const isPlainObject = (v) => v && typeof v === "object" && !Array.isArray(v);

/** Returns cleaned data object, or null when the file is not ours.
    Values are sanitized (deduped, range-checked, type-checked, proof
    links normalized to http(s)) rather than trusted as-is. */
export function validateBackup(payload) {
  if (!isPlainObject(payload) || payload.app !== "proofuni" || !isPlainObject(payload.data)) return null;
  const known = state.careers.length ? new Set(state.careers.map((c) => c.slug)) : null;
  const knownSlug = (slug) => typeof slug === "string" && (!known || known.has(slug));
  const data = {};
  for (const [key, value] of Object.entries(payload.data)) {
    if (!BACKUP_KEYS.includes(key)) continue; // ignore foreign keys
    if (key === LS.saved) {
      if (!Array.isArray(value)) return null;
      data[key] = [...new Set(value.filter(knownSlug))];
    } else if (key === LS.progress) {
      if (!isPlainObject(value)) return null;
      const clean = {};
      for (const [slug, months] of Object.entries(value)) {
        if (!knownSlug(slug) || !Array.isArray(months)) continue;
        const valid = [...new Set(months.filter(
          (n) => Number.isInteger(n) && n >= 0 && n < 12))].sort((a, b) => a - b);
        if (valid.length) clean[slug] = valid;
      }
      data[key] = clean;
    } else if (key === LS.proofLinks) {
      if (!isPlainObject(value)) return null;
      const clean = {};
      for (const [slug, months] of Object.entries(value)) {
        if (!knownSlug(slug) || !isPlainObject(months)) continue;
        for (const [index, url] of Object.entries(months)) {
          const i = Number(index);
          const safe = Number.isInteger(i) && i >= 0 && i < 12
            ? normalizeProofUrl(url) : "";
          if (safe) (clean[slug] ||= {})[i] = safe;
        }
      }
      data[key] = clean;
    } else if (key === LS.studentId) {
      if (!isPlainObject(value)) return null;
      data[key] = {
        name: typeof value.name === "string" ? value.name.slice(0, 60) : "",
        handle: typeof value.handle === "string" ? value.handle.slice(0, 40) : "",
        major: knownSlug(value.major) ? value.major : "",
      };
    } else if (key === LS.reminder) {
      if (!isPlainObject(value)) return null;
      data[key] = {
        slug: knownSlug(value.slug) ? value.slug : "",
        day: DAYS.some((d) => d.value === value.day) ? value.day : "MO",
        time: /^([01]\d|2[0-3]):[0-5]\d$/.test(value.time) ? value.time : "19:00",
      };
    } else if (key === LS.last) {
      if (value !== null && !isPlainObject(value)) return null;
      data[key] = value && knownSlug(value.slug)
        ? { slug: value.slug, at: Number(value.at) || Date.now() } : null;
    } else if (key === LS.theme) {
      if (value !== "light" && value !== "dark") return null;
      data[key] = value;
    } else if (key === LS.pace) {
      if (!["fast", "steady", "relaxed"].includes(value)) return null;
      data[key] = value;
    } else if (key === LS.lang) {
      if (value !== "en" && value !== "tl") return null;
      data[key] = value;
    } else {
      if (typeof value !== "string") return null;
      data[key] = value;
    }
  }
  // An empty/foreign file must not wipe the user's data on restore.
  return Object.keys(data).length ? data : null;
}

function applyBackup(data) {
  const previous = {};
  for (const key of BACKUP_KEYS) previous[key] = localStorage.getItem(key);
  try {
    for (const key of BACKUP_KEYS) {
      if (!(key in data)) { localStorage.removeItem(key); continue; }
      localStorage.setItem(key, STRING_KEYS.has(key) ? data[key] : JSON.stringify(data[key]));
    }
  } catch {
    // Quota/private-mode failure mid-restore: roll back, keep old data.
    for (const key of BACKUP_KEYS) {
      try {
        if (previous[key] === null) localStorage.removeItem(key);
        else localStorage.setItem(key, previous[key]);
      } catch { /* nothing more we can do */ }
    }
    toast(t("backupFailed"));
    return;
  }
  try { sessionStorage.setItem("proofuni_imported", "1"); } catch { /* ignore */ }
  location.reload();
}

export function exportBackup() {
  const date = new Date().toISOString().slice(0, 10);
  downloadBlob(
    new Blob([JSON.stringify(collectBackup(), null, 2)], { type: "application/json" }),
    `proofuni-backup-${date}.json`);
  toast(t("backupExported"));
}

async function importBackupFile(file) {
  if (file.size > 1024 * 1024) { toast(t("backupInvalid")); return; } // legit backups are KBs
  let payload;
  try { payload = JSON.parse(await file.text()); }
  catch { toast(t("backupInvalid")); return; }
  const data = validateBackup(payload);
  if (!data) { toast(t("backupInvalid")); return; }
  showTool(t("backupConfirmTitle"), `
    <p class="muted tool-body-text">${esc(t("backupConfirmBody"))}</p>
    <div class="d-flex gap-2 mt-3 flex-wrap tool-actions">
      <button class="btn btn-ink" id="backupRestore" type="button"><i data-lucide="history"></i> ${esc(t("backupRestore"))}</button>
      <button class="btn btn-outline-ink" id="backupCancel" type="button">${esc(t("backupCancel"))}</button>
    </div>`, () => {
    $("#backupRestore").addEventListener("click", () => applyBackup(data));
    $("#backupCancel").addEventListener("click", hideTool);
  });
}

/* ---------- Delegated wiring (drawer + board buttons) ---------- */
export function bindExtras() {
  document.addEventListener("click", (e) => {
    const cert = e.target.closest("[data-cert]");
    if (cert) {
      const career = state.careers.find((c) => c.slug === cert.dataset.cert);
      if (career) openCertificate(career);
      return;
    }
    const certDownload = e.target.closest("[data-cert-download]");
    if (certDownload) {
      const career = state.careers.find((c) => c.slug === certDownload.dataset.certDownload);
      if (career) downloadCertificate(career);
      return;
    }
    const certShare = e.target.closest("[data-cert-share]");
    if (certShare) {
      const career = state.careers.find((c) => c.slug === certShare.dataset.certShare);
      if (career) shareCertificate(career);
      return;
    }
    if (e.target.closest("[data-reset-data]")) { confirmResetData(); return; }
    const reminder = e.target.closest("[data-reminder]");
    if (reminder) { openReminder(reminder.dataset.reminder || undefined); return; }
    if (e.target.closest("#exportBackup")) { exportBackup(); return; }
    if (e.target.closest("#importBackup")) { $("#importBackupFile")?.click(); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id !== "importBackupFile") return;
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (file) importBackupFile(file);
  });
  initReminderWatcher();
}
