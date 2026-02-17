// SnapText OCR - Popup
/* global snapBrowser, Tesseract */
const api = globalThis.snapBrowser || globalThis.chrome;
document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Theme
  const theme = (await api.storage.local.get(['theme'])).theme || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('btn-theme').textContent = theme === 'dark' ? '☀️' : '🌙';

  document.getElementById('btn-theme').addEventListener('click', toggleTheme);
  document.getElementById('btn-area').addEventListener('click', startAreaSelect);
  document.getElementById('btn-paste').addEventListener('click', pasteFromClipboard);
  document.getElementById('btn-copy').addEventListener('click', copyResult);

  // Paste handler
  document.addEventListener('paste', handlePaste);

  loadHistory();
  loadScanCount();
}

async function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  document.getElementById('btn-theme').textContent = next === 'dark' ? '☀️' : '🌙';
  await api.storage.local.set({ theme: next });
}

function startAreaSelect() {
  api.runtime.sendMessage({ action: 'start-area-select' });
  window.close();
}

async function pasteFromClipboard() {
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imageType = item.types.find(t => t.startsWith('image/'));
      if (imageType) {
        const blob = await item.getType(imageType);
        const dataUrl = await blobToDataUrl(blob);
        await runOCR(dataUrl, 'clipboard');
        return;
      }
    }
    showError('No image found in clipboard');
  } catch (err) {
    showError('Could not read clipboard: ' + err.message);
  }
}

function handlePaste(e) {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const blob = item.getAsFile();
      const reader = new FileReader();
      reader.onload = () => runOCR(reader.result, 'clipboard');
      reader.readAsDataURL(blob);
      return;
    }
  }
}

async function runOCR(imageSource, source) {
  showProgress(0, 'Initializing OCR...');
  hideError();
  hideResult();

  try {
    const workerPath = api.runtime.getURL('lib/worker.min.js');
    const langPath = api.runtime.getURL('lib/');

    showProgress(20, 'Loading OCR engine...');

    const worker = await Tesseract.createWorker('eng', 1, {
      workerPath,
      langPath,
      corePath: api.runtime.getURL('lib/'),
      gzip: true,
      logger: m => {
        if (m.status === 'recognizing text') {
          showProgress(40 + Math.round(m.progress * 50), 'Recognizing text...');
        }
      }
    });

    showProgress(40, 'Processing image...');

    const { data: { text } } = await worker.recognize(imageSource);
    await worker.terminate();

    const cleanText = text.trim();
    if (!cleanText) {
      showProgress(100, 'Done');
      hideProgress();
      showError('No text found in image');
      return;
    }

    showResult(cleanText);
    hideProgress();

    // Save
    api.runtime.sendMessage({
      action: 'save-extraction',
      data: { text: cleanText, source }
    });
    api.runtime.sendMessage({ action: 'increment-scan-count' }, () => loadScanCount());

    loadHistory();

  } catch (err) {
    console.error('OCR failed:', err);
    hideProgress();
    showError('OCR failed: ' + err.message);
  }
}

function showResult(text) {
  document.getElementById('result-section').style.display = 'block';
  document.getElementById('result-text').value = text;
}

function hideResult() {
  document.getElementById('result-section').style.display = 'none';
}

function showProgress(pct, msg) {
  document.getElementById('progress-section').style.display = 'block';
  document.getElementById('progress-fill').style.width = pct + '%';
  if (msg) document.getElementById('progress-text').textContent = msg;
}

function hideProgress() {
  document.getElementById('progress-section').style.display = 'none';
}

function showError(msg) {
  document.getElementById('error-section').style.display = 'block';
  document.getElementById('error-text').textContent = msg;
}

function hideError() {
  document.getElementById('error-section').style.display = 'none';
}

async function copyResult() {
  const text = document.getElementById('result-text').value;
  if (!text) return;
  await navigator.clipboard.writeText(text);
  const btn = document.getElementById('btn-copy');
  btn.innerHTML = '✓';
  setTimeout(() => {
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="5" y="5" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/><path d="M3 11V3h8" stroke="currentColor" stroke-width="1.5"/></svg>';
  }, 1500);
}

async function loadHistory() {
  api.runtime.sendMessage({ action: 'get-history' }, (resp) => {
    const list = document.getElementById('history-list');
    const history = resp?.history || [];
    if (!history.length) {
      list.innerHTML = '<p class="empty-state">No extractions yet</p>';
      return;
    }
    list.innerHTML = history.map(item => `
      <div class="history-item" data-text="${escapeAttr(item.text)}">
        <div class="preview">${escapeHtml(item.preview)}</div>
        <div class="meta">
          <span>${item.source}</span>
          <span>${timeAgo(item.timestamp)}</span>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.history-item').forEach(el => {
      el.addEventListener('click', () => {
        showResult(el.dataset.text);
      });
    });
  });
}

async function loadScanCount() {
  api.runtime.sendMessage({ action: 'get-scan-count' }, (resp) => {
    document.getElementById('scan-count').textContent = (resp?.count || 0) + ' scans today';
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function escapeAttr(s) {
  return s.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  return Math.floor(hrs / 24) + 'd ago';
}
