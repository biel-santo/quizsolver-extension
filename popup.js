chrome.storage.local.get("apiKey", ({ apiKey }) => {
  if (apiKey) {
    document.getElementById("apiKey").value = apiKey;
    setStatus("✅ Chave configurada", "#7fff5f");
  }
});

function setStatus(msg, color) {
  const el = document.getElementById("status");
  el.textContent = msg;
  el.style.color = color || "#7fff5f";
}

function saveKey() {
  const key = document.getElementById("apiKey").value.trim();
  if (!key) { setStatus("❌ Cole sua chave primeiro", "#ff5fa0"); return; }
  chrome.storage.local.set({ apiKey: key }, () => {
    setStatus("✅ Salvo! ✅ Salvo! Recarregue a aba do curso..");
    // Tell background to re-inject into all tabs
    chrome.runtime.sendMessage({ action: "keyUpdated" });
    setTimeout(() => setStatus(""), 4000);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("saveBtn").addEventListener("click", saveKey);
  document.getElementById("apiKey").addEventListener("keydown", (e) => {
    if (e.key === "Enter") saveKey();
  });
});
