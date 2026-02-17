// SnapText OCR - Service Worker
try { importScripts('../lib/browser-polyfill.js'); } catch (e) { /* not a service worker context */ }
const api = globalThis.snapBrowser || globalThis.browser || globalThis.chrome;

// Create context menu on install
api.runtime.onInstalled.addListener(() => {
  api.contextMenus.create({
    id: 'snaptext-ocr',
    title: 'Extract text from image',
    contexts: ['image']
  });
});

// Handle context menu click
api.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'snaptext-ocr' && info.srcUrl) {
    try {
      // Send image URL to content script for OCR
      await api.tabs.sendMessage(tab.id, {
        action: 'ocr-image-url',
        url: info.srcUrl
      });
    } catch (e) {
      console.error('Failed to send message to content script:', e);
    }
  }
});

// Handle toolbar icon click — start area selection
api.action.onClicked.addListener(async (tab) => {
  // This only fires if there's no popup. We use popup, so this won't fire.
  // Area selection is triggered from the popup instead.
});

// Listen for messages from popup/content
api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'start-area-select') {
    api.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        api.tabs.sendMessage(tabs[0].id, { action: 'start-area-select' });
      }
    });
    sendResponse({ ok: true });
    return false;
  }

  if (msg.action === 'save-extraction') {
    saveExtraction(msg.data);
    sendResponse({ ok: true });
    return false;
  }

  if (msg.action === 'get-history') {
    api.storage.local.get(['history'], (result) => {
      sendResponse({ history: result.history || [] });
    });
    return true; // async
  }

  if (msg.action === 'increment-scan-count') {
    incrementScanCount().then(count => sendResponse({ count }));
    return true;
  }

  if (msg.action === 'get-scan-count') {
    getScanCount().then(count => sendResponse({ count }));
    return true;
  }

  if (msg.action === 'capture-visible-tab') {
    api.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      sendResponse(dataUrl);
    });
    return true;
  }
});

async function saveExtraction(data) {
  const result = await api.storage.local.get(['history']);
  const history = result.history || [];
  history.unshift({
    text: data.text,
    source: data.source,
    timestamp: Date.now(),
    preview: data.text.substring(0, 100)
  });
  // Keep last 20
  if (history.length > 20) history.length = 20;
  await api.storage.local.set({ history });
}

async function incrementScanCount() {
  const today = new Date().toISOString().split('T')[0];
  const result = await api.storage.local.get(['scanCount']);
  const sc = result.scanCount || { date: today, count: 0 };
  if (sc.date !== today) {
    sc.date = today;
    sc.count = 0;
  }
  sc.count++;
  await api.storage.local.set({ scanCount: sc });
  return sc.count;
}

async function getScanCount() {
  const today = new Date().toISOString().split('T')[0];
  const result = await api.storage.local.get(['scanCount']);
  const sc = result.scanCount || { date: today, count: 0 };
  if (sc.date !== today) return 0;
  return sc.count;
}
