"use strict";

// Only clipboard interaction; downloads and release information also work
// with JavaScript disabled. No network requests, analytics or local storage.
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
