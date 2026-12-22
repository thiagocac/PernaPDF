"use strict";

// Clipboard and local integrity check only. No analytics, uploads or storage.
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
      report("error", "Não foi possível conferir o arquivo. Use o comando do PowerShell abaixo.");
    }
  });
}
