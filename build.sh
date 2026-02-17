#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
DIST="$ROOT/dist"

# Shared files to copy
SHARED_FILES=(
  "popup/popup.html"
  "popup/popup.js"
  "popup/popup.css"
  "content/content.js"
  "content/content.css"
  "background/service-worker.js"
  "lib/browser-polyfill.js"
  "lib/tesseract.min.js"
  "lib/tesseract-core-simd-lstm.js"
  "lib/tesseract-core-simd-lstm.wasm"
  "lib/tesseract-core-simd-lstm.wasm.js"
  "lib/tesseract-core-simd.wasm"
  "lib/tesseract-core-simd.js"
  "lib/tesseract-core-simd.wasm.js"
  "lib/worker.min.js"
  "lib/eng.traineddata.gz"
  "icons/icon-16.png"
  "icons/icon-32.png"
  "icons/icon-48.png"
  "icons/icon-128.png"
)

copy_shared() {
  local dest="$1"
  for f in "${SHARED_FILES[@]}"; do
    mkdir -p "$dest/$(dirname "$f")"
    cp "$ROOT/$f" "$dest/$f"
  done
}

build_chrome() {
  echo "🔵 Building Chrome..."
  rm -rf "$DIST/chrome"
  mkdir -p "$DIST/chrome"
  copy_shared "$DIST/chrome"
  cp "$ROOT/manifest.json" "$DIST/chrome/manifest.json"
  (cd "$DIST/chrome" && zip -r -q "$DIST/snaptext-chrome.zip" .)
  echo "   ✓ dist/chrome/ + dist/snaptext-chrome.zip"
}

build_firefox() {
  echo "🦊 Building Firefox..."
  rm -rf "$DIST/firefox"
  mkdir -p "$DIST/firefox"
  copy_shared "$DIST/firefox"
  cp "$ROOT/manifest-firefox.json" "$DIST/firefox/manifest.json"
  (cd "$DIST/firefox" && zip -r -q "$DIST/snaptext-firefox.zip" .)
  echo "   ✓ dist/firefox/ + dist/snaptext-firefox.zip"
}

build_safari() {
  echo "🧭 Building Safari..."
  rm -rf "$DIST/safari"
  mkdir -p "$DIST/safari"
  copy_shared "$DIST/safari"
  cp "$ROOT/manifest.json" "$DIST/safari/manifest.json"
  echo "   ✓ dist/safari/ (use xcrun safari-web-extension-converter to create Xcode project)"
}

case "${1:-all}" in
  chrome)  build_chrome ;;
  firefox) build_firefox ;;
  safari)  build_safari ;;
  all)     build_chrome; build_firefox; build_safari ;;
  *)       echo "Usage: $0 [chrome|firefox|safari|all]"; exit 1 ;;
esac

echo "✅ Done!"
