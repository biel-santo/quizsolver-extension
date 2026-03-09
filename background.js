// Inject API key into all frames of the active tab as a global variable
async function injectApiKey(tabId) {
  const { apiKey } = await chrome.storage.local.get("apiKey");
  if (!apiKey) return;
  chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: (key) => { window.__QS_API_KEY__ = key; },
    args: [apiKey]
  }).catch(() => {}); // ignore errors on restricted pages
}

// Inject key whenever a tab finishes loading
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'complete') {
    injectApiKey(tabId);
  }
});

// Also inject when extension command fires
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "solve-question" && tab) {
    injectApiKey(tab.id);
  }
});

// Re-inject when popup saves a new key
chrome.runtime.onMessage.addListener((request) => {
  if (request.action === "keyUpdated") {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(t => injectApiKey(t.id));
    });
  }
});
