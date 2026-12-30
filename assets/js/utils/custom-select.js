/* ============================================================
   proofuni · utils/custom-select.js
   Fully custom dropdown — no native <select> anywhere.
   Usage:
     const select = createCustomSelect(mountEl, {
       options: [{ value, label }],
       value: initialValue,
       align: "left" | "right",
       ariaLabel: "Sort careers",
       onChange: (value) => { ... },
     });
     select.setValue(v); select.getValue();
   ============================================================ */

import { esc, refreshIcons } from "./ui.js?v=29";

let selectUid = 0;
export function createCustomSelect(mount, { options, value, align = "right", ariaLabel = "Select", icon = null, onChange }) {
  // Re-creating a select on the same mount (language switch, reminder
  // modal) must not stack document listeners from the old instance.
  mount._selectAbort?.abort();
  const abort = new AbortController();
  mount._selectAbort = abort;
  const { signal } = abort;
  const menuId = `custom-select-menu-${++selectUid}`;
  let current = value ?? options[0]?.value;
  mount.classList.add("custom-select");
  mount.innerHTML = `
    <button type="button" class="custom-select-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menuId}" aria-label="${esc(ariaLabel)}">
      ${icon ? `<i data-lucide="${icon}"></i>` : ""}<span class="custom-select-label"></span>
      <i data-lucide="chevron-down" class="chev"></i>
    </button>
    <div id="${menuId}" class="custom-select-menu ${align === "left" ? "align-left" : ""}" role="listbox" aria-label="${esc(ariaLabel)}"></div>`;

  const button = mount.querySelector(".custom-select-btn");
  const label = mount.querySelector(".custom-select-label");
  const menu = mount.querySelector(".custom-select-menu");

  function renderMenu() {
    menu.innerHTML = options.map((option) => `
      <button type="button" class="custom-option ${option.value === current ? "selected" : ""}" tabindex="-1"
              role="option" aria-selected="${option.value === current}" data-value="${esc(option.value)}">
        <span>${esc(option.label)}</span>
        ${option.value === current ? `<i data-lucide="check"></i>` : ""}
      </button>`).join("");
    label.textContent = options.find((o) => o.value === current)?.label ?? "";
    refreshIcons();
  }

  function setOpen(open) {
    if (open) {
      // Flip upward when the menu would run off the bottom of the
      // viewport (mobile sort sits low under the hero).
      const rect = button.getBoundingClientRect();
      const menuHeight = Math.min(320, options.length * 44 + 16);
      const below = window.innerHeight - rect.bottom;
      mount.classList.toggle("open-up", below < menuHeight + 16 && rect.top > below);
    }
    mount.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  }
  const isOpen = () => mount.classList.contains("open");

  button.addEventListener("click", (e) => {
    e.stopPropagation();
    // Close any other open dropdown first.
    document.querySelectorAll(".custom-select.open").forEach((el) => {
      if (el !== mount) el.classList.remove("open");
    });
    setOpen(!isOpen());
  });

  menu.addEventListener("click", (e) => {
    const option = e.target.closest("[data-value]");
    if (!option) return;
    current = option.dataset.value;
    renderMenu();
    setOpen(false);
    button.focus();
    onChange?.(current);
  });

  document.addEventListener("click", (e) => {
    if (isOpen() && !mount.contains(e.target)) setOpen(false);
  }, { signal });
  mount.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { setOpen(false); button.focus(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!isOpen()) setOpen(true);
    const opts = [...menu.querySelectorAll("[data-value]")];
    const at = opts.indexOf(document.activeElement);
    const next = e.key === "ArrowDown"
      ? opts[Math.min(at + 1, opts.length - 1)] || opts[0]
      : opts[Math.max(at - 1, 0)] || opts[opts.length - 1];
    (at === -1
      ? menu.querySelector(".custom-option.selected") || opts[0]
      : next)?.focus();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) setOpen(false);
  }, { signal });

  renderMenu();
  return {
    getValue: () => current,
    setValue(next) { current = next; renderMenu(); },
  };
}
