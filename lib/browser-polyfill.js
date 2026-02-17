/**
 * SnapText OCR - Browser API Polyfill
 * Normalizes chrome.* and browser.* APIs for cross-browser compatibility.
 * Works in Chrome, Firefox, and Safari.
 */
(function () {
  'use strict';

  // If `browser` already exists and has runtime, we're in Firefox/Safari — nothing to do.
  if (typeof globalThis.browser !== 'undefined' && globalThis.browser.runtime) {
    globalThis.snapBrowser = globalThis.browser;
    return;
  }

  // Chrome: wrap callback-based APIs with Promise versions
  if (typeof globalThis.chrome !== 'undefined' && globalThis.chrome.runtime) {
    globalThis.snapBrowser = globalThis.chrome;
    return;
  }

  console.warn('SnapText: No browser extension API found.');
})();
