// SnapText OCR - Content Script
/* global snapBrowser */
(function() {
  const api = globalThis.snapBrowser || globalThis.chrome;
  let overlay = null;
  let selBox = null;
  let startX, startY;
  let isSelecting = false;

  api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'start-area-select') {
      startAreaSelect();
      sendResponse({ ok: true });
    }
    if (msg.action === 'ocr-image-url') {
      ocrFromUrl(msg.url);
      sendResponse({ ok: true });
    }
    return false;
  });

  function startAreaSelect() {
    removeOverlay();
    overlay = document.createElement('div');
    overlay.id = 'snaptext-overlay';
    document.body.appendChild(overlay);

    overlay.addEventListener('mousedown', onMouseDown);
    overlay.addEventListener('mousemove', onMouseMove);
    overlay.addEventListener('mouseup', onMouseUp);
    document.addEventListener('keydown', onEsc);
  }

  function onEsc(e) {
    if (e.key === 'Escape') removeOverlay();
  }

  function onMouseDown(e) {
    isSelecting = true;
    startX = e.clientX;
    startY = e.clientY;
    selBox = document.createElement('div');
    selBox.id = 'snaptext-selection';
    selBox.style.left = startX + 'px';
    selBox.style.top = startY + 'px';
    selBox.style.width = '0px';
    selBox.style.height = '0px';
    document.body.appendChild(selBox);
  }

  function onMouseMove(e) {
    if (!isSelecting || !selBox) return;
    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);
    selBox.style.left = x + 'px';
    selBox.style.top = y + 'px';
    selBox.style.width = w + 'px';
    selBox.style.height = h + 'px';
  }

  async function onMouseUp(e) {
    if (!isSelecting) return;
    isSelecting = false;
    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);
    removeOverlay();

    if (w < 10 || h < 10) return;

    // Capture the selected area
    try {
      showProgress(0);
      showToast('Capturing area...');
      
      // Use html2canvas-like approach: capture via background
      // Actually, we'll use the visible tab capture API via background
      const response = await captureAndCrop(x, y, w, h);
      if (response) {
        await runOCR(response, 'area-select');
      }
    } catch (err) {
      showToast('Failed to capture area: ' + err.message);
      setTimeout(hideProgress, 2000);
    }
  }

  async function captureAndCrop(x, y, w, h) {
    return new Promise((resolve, reject) => {
      // Ask background to capture visible tab
      api.runtime.sendMessage({ action: 'capture-tab' }, (resp) => {
        // Fallback: capture using canvas from the page itself
        // Since we can't use api.tabs.captureVisibleTab from content script,
        // we'll use a different approach
      });

      // Use canvas to capture the viewport
      // We need to screenshot the page - let's use the selection coordinates
      // and capture from the actual page content
      const canvas = document.createElement('canvas');
      const dpr = window.devicePixelRatio || 1;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');

      // Try using html2canvas-like approach with foreignObject
      const svgData = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${w * dpr}" height="${h * dpr}">
          <foreignObject width="${w}" height="${h}" style="transform: scale(${dpr}); transform-origin: 0 0;">
            ${new XMLSerializer().serializeToString(document.documentElement)}
          </foreignObject>
        </svg>`;

      // This approach has CORS issues, so let's use a simpler method
      // Instead, capture visible elements within the selection as an image
      
      // Simpler: use window screenshot via chrome API
      // Send to background for tab capture
      api.runtime.sendMessage({ 
        action: 'capture-visible-tab',
        crop: { x, y, w, h, dpr }
      }, (dataUrl) => {
        if (api.runtime.lastError || !dataUrl) {
          reject(new Error('Could not capture tab'));
          return;
        }
        // Crop the captured image
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, x * dpr, y * dpr, w * dpr, h * dpr, 0, 0, w * dpr, h * dpr);
          resolve(canvas.toDataURL('image/png'));
        };
        img.onerror = () => reject(new Error('Failed to load capture'));
        img.src = dataUrl;
      });
    });
  }

  async function ocrFromUrl(url) {
    showProgress(0);
    showToast('Loading image...');
    try {
      // Fetch the image and convert to data URL
      const response = await fetch(url);
      const blob = await response.blob();
      const reader = new FileReader();
      const dataUrl = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      await runOCR(dataUrl, 'context-menu');
    } catch (err) {
      // Try direct URL
      try {
        await runOCR(url, 'context-menu');
      } catch (err2) {
        showToast('Failed to process image: ' + err2.message);
        setTimeout(hideProgress, 2000);
      }
    }
  }

  async function runOCR(imageSource, source) {
    showToast('Running OCR...');
    showProgress(30);

    try {
      const workerUrl = api.runtime.getURL('lib/worker.min.js');
      const langUrl = api.runtime.getURL('lib/eng.traineddata.gz');
      
      // Load tesseract if not loaded
      if (!window.Tesseract) {
        await loadScript(api.runtime.getURL('lib/tesseract.min.js'));
      }

      showProgress(50);

      const worker = await window.Tesseract.createWorker('eng', 1, {
        workerPath: workerUrl,
        langPath: api.runtime.getURL('lib/'),
        corePath: api.runtime.getURL('lib/'),
        gzip: true,
      });

      showProgress(70);

      const { data: { text } } = await worker.recognize(imageSource);
      await worker.terminate();

      showProgress(100);

      const cleanText = text.trim();
      if (!cleanText) {
        showToast('No text found in image');
        setTimeout(hideProgress, 2000);
        return;
      }

      // Copy to clipboard
      await navigator.clipboard.writeText(cleanText);
      
      // Save to history
      api.runtime.sendMessage({
        action: 'save-extraction',
        data: { text: cleanText, source }
      });

      // Increment scan count
      api.runtime.sendMessage({ action: 'increment-scan-count' });

      showToast('✓ Text copied to clipboard! (' + cleanText.length + ' chars)');
      setTimeout(hideProgress, 1000);
      setTimeout(hideToast, 3000);

    } catch (err) {
      console.error('SnapText OCR error:', err);
      showToast('OCR failed: ' + err.message);
      setTimeout(hideProgress, 2000);
    }
  }

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function showToast(msg) {
    let t = document.getElementById('snaptext-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'snaptext-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
  }

  function hideToast() {
    const t = document.getElementById('snaptext-toast');
    if (t) { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }
  }

  function showProgress(pct) {
    let p = document.getElementById('snaptext-progress');
    if (!p) {
      p = document.createElement('div');
      p.id = 'snaptext-progress';
      document.body.appendChild(p);
    }
    p.style.width = pct + '%';
  }

  function hideProgress() {
    const p = document.getElementById('snaptext-progress');
    if (p) p.remove();
  }

  function removeOverlay() {
    if (overlay) { overlay.remove(); overlay = null; }
    if (selBox) { selBox.remove(); selBox = null; }
    document.removeEventListener('keydown', onEsc);
    isSelecting = false;
  }
})();
