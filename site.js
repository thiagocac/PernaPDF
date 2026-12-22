"use strict";

// Clipboard, local integrity check and catalog filtering. No analytics, uploads or storage.
const copyStatus = document.getElementById("copy-status");

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const hash = document.getElementById(button.dataset.copy);
    if (!hash) return;
    try {
      await navigator.clipboard.writeText(hash.textContent.trim());
      copyStatus.textContent = "SHA-256 copiado.";
    } catch {
      // Select the checksum so it can be copied manually.
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(hash);
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = "SHA-256 selecionado. Use Ctrl+C para copiar.";
    }
  });
});

const check = document.getElementById("check-installer");
const statusLine = document.getElementById("check-result");
if (check && statusLine && window.crypto?.subtle) {
  document.getElementById("local-check").hidden = false;
  let generation = 0;
  check.addEventListener("change", async () => {
    const current = ++generation;
    function report(state, message) {
      if (current !== generation) return;
      statusLine.dataset.state = state;
      statusLine.textContent = message;
    }
    const file = check.files[0];
    if (!file) return report("idle", "");
    const type = /\.(exe|msi)$/i.exec(file.name)?.[1].toLowerCase();
    if (!type) return report("invalid", "Escolha apenas um instalador EXE ou MSI.");
    const other = "Arquivo diferente da versão publicada. Não execute esta cópia. Baixe o instalador nesta página.";
    if (file.size === 0 || file.size > 100 * 1024 * 1024) return report("mismatch", other);
    report("pending", "Conferindo o arquivo neste dispositivo…");
    try {
      const data = await file.arrayBuffer();
      if (current !== generation) return;
      const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
      const digest = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
      const published = document.getElementById(type + "-hash").textContent.trim();
      if (digest !== published) return report("mismatch", other);
      report("match", "O SHA-256 confere com o instalador " + type.toUpperCase() + " publicado acima.");
    } catch {
      report("error", "Não foi possível conferir o arquivo. Tente novamente.");
    }
  });
}

 
// Catalog filters enhance the static, fully readable feature list.
const catalog = document.getElementById("catalog-controls");
const search = document.getElementById("feature-search");
const clearSearch = document.getElementById("clear-search");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const featureCards = [...document.querySelectorAll("#feature-grid .feature")];
const count = document.getElementById("catalog-count");
const empty = document.getElementById("catalog-empty");
const reset = document.getElementById("reset-catalog");

if (catalog && search && clearSearch && count && empty && reset && filterButtons.length && featureCards.length) {
  const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const searchableCards = featureCards.map((card) => ({
    element: card,
    category: card.dataset.category,
    text: normalize(card.textContent + " " + card.dataset.category)
  }));
  let category = "all";
  function updateCatalog() {
    const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const card of searchableCards) {
      const matchesCategory = category === "all" || category === card.category;
      const matchesSearch = terms.every((term) => card.text.includes(term));
      card.element.hidden = !(matchesCategory && matchesSearch);
      if (!card.element.hidden) visible++;
    }
    for (const button of filterButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === category));
    }
    clearSearch.hidden = search.value.length === 0;
    empty.hidden = visible !== 0;
    count.textContent = visible === 1
      ? "1 funcionalidade encontrada"
      : visible + " funcionalidades encontradas";
  }

  search.addEventListener("input", updateCatalog);
  for (const button of filterButtons) {
    button.addEventListener("click", () => {
      category = button.dataset.filter;
      updateCatalog();
    });
  }
  clearSearch.addEventListener("click", () => {
    search.value = "";
    updateCatalog();
    search.focus();
  });
  reset.addEventListener("click", () => {
    category = "all";
    search.value = "";
    updateCatalog();
    search.focus();
  });
  catalog.hidden = false;
  updateCatalog();
}


// Move the screenshot gently with the pointer on mouse-equipped devices.
const product = document.querySelector(".product");
const tiltPreference = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
if (product) {
  const resetTilt = () => {
    product.classList.remove("is-tilting");
    for (const property of ["--product-tilt-x", "--product-tilt-y", "--product-shift-x", "--product-shift-y"]) {
      product.style.removeProperty(property);
    }
  };
  product.addEventListener("pointermove", (event) => {
    if (!tiltPreference.matches || event.pointerType !== "mouse") return;
    const bounds = product.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const horizontal = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    const vertical = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    product.classList.add("is-tilting");
    product.style.setProperty("--product-tilt-x", (-vertical * 5).toFixed(2) + "deg");
    product.style.setProperty("--product-tilt-y", (horizontal * 6).toFixed(2) + "deg");
    product.style.setProperty("--product-shift-x", (horizontal * 6).toFixed(2) + "px");
    product.style.setProperty("--product-shift-y", (vertical * 4).toFixed(2) + "px");
  });
  product.addEventListener("pointerleave", resetTilt);
  product.addEventListener("pointercancel", resetTilt);
  window.addEventListener("pointermove", (event) => {
    if (product.classList.contains("is-tilting") && !product.contains(event.target)) resetTilt();
  }, { passive: true });
  window.addEventListener("scroll", resetTilt, { passive: true });
  window.addEventListener("blur", resetTilt);
  tiltPreference.addEventListener("change", resetTilt);
}
