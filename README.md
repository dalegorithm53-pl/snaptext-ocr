# SnapText OCR

<p align="center">
  <img src="icons/icon-128.png" alt="SnapText OCR logo" width="96" />
</p>

<p align="center">
  <strong>Extract text from any image with one click.</strong><br/>
  Client-side OCR — no server, no API keys, 100% private.
</p>

<p align="center">
  <a href="https://github.com/dalegorithm53-pl/snaptext-ocr/releases"><img src="https://img.shields.io/github/v/release/dalegorithm53-pl/snaptext-ocr?style=flat-square&color=4f46e5" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/manifest-v3-green?style=flat-square" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/browsers-Chrome%20%7C%20Firefox%20%7C%20Safari-orange?style=flat-square" alt="Chrome, Firefox, Safari" />
  <img src="https://img.shields.io/badge/OCR-Tesseract.js%20v5-red?style=flat-square" alt="Tesseract.js v5" />
</p>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🖱️ **Right-click any image** | Context menu → "Extract text from image" on any `<img>` or image link |
| 🔲 **Area selection** | Click the toolbar icon, drag to select any screen region |
| 📋 **Clipboard paste** | `Ctrl+V` / `Cmd+V` in the popup to OCR images copied to clipboard |
| ⚡ **One-click copy** | Extracted text copies to clipboard instantly |
| 🕒 **History** | Last 20 extractions saved locally — searchable and re-copyable |
| 🌙 **Dark mode** | Follows system preference automatically |
| 🔒 **100% private** | All OCR runs client-side via Tesseract.js — nothing leaves your device |
| 🌐 **Cross-browser** | Single codebase for Chrome, Firefox, and Safari (MV3) |

---

## 📸 Screenshots

> _Screenshots coming soon. Install the extension and give it a try!_

<!-- 
  Replace the placeholder below with actual screenshots once available.

  ![Right-click context menu](docs/screenshots/context-menu.png)
  ![Popup with extracted text](docs/screenshots/popup.png)
  ![Area selection overlay](docs/screenshots/area-select.png)
-->

---

## 🚀 Installation

### Chrome Web Store

> 🔗 **[Install from the Chrome Web Store](#)** _(link coming soon)_

### Firefox Add-ons (AMO)

> 🔗 **[Install from Firefox Add-ons](#)** _(link coming soon)_

### Load from Source (Developer / Sideload)

#### Chrome

1. Clone or download this repo
2. Open `chrome://extensions/`
3. Enable **Developer mode** (toggle — top right)
4. Click **Load unpacked** → select the repo root (or `dist/chrome/` after building)
5. Pin the SnapText OCR icon in the toolbar

#### Firefox

1. Run `npm run build:firefox` (or `bash build.sh firefox`)
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on** → select `dist/firefox/manifest.json`
4. For persistent development: `npm run dev:firefox`

#### Safari

Safari requires converting to an Xcode project via Apple's converter:

```bash
# 1. Build the Safari source
npm run build:safari

# 2. Convert (requires Xcode + Command Line Tools)
xcrun safari-web-extension-converter dist/safari/ \
  --project-location dist/safari-xcode \
  --app-name "SnapText OCR" \
  --bundle-identifier com.example.snaptext-ocr

# 3. Open the generated Xcode project, build, and run
# 4. In Safari → Settings → Extensions, enable SnapText OCR
```

> **Requirements:** macOS 12+ / iOS 15+, Xcode with Command Line Tools

---

## 🛠️ Build

### Prerequisites

- **Node.js** 18+
- **Firefox** (for `web-ext` dev workflow)
- **Xcode + Command Line Tools** (Safari only)

### Commands

```bash
# Install dev dependencies
npm install

# Build all browsers
npm run build:all

# Build individual targets
npm run build:chrome    # → dist/chrome/ + dist/snaptext-chrome.zip
npm run build:firefox   # → dist/firefox/ + dist/snaptext-firefox.zip
npm run build:safari    # → dist/safari/

# Firefox live reload
npm run dev:firefox

# Lint Firefox extension
npm run lint:firefox
```

### Project Structure

```
snaptext-ocr/
├── manifest.json               # Chrome / Safari manifest (MV3)
├── manifest-firefox.json       # Firefox manifest (MV3 + gecko settings)
├── background/
│   └── service-worker.js       # Background script
├── content/
│   ├── content.js              # Area select + context menu OCR
│   └── content.css
├── popup/
│   ├── popup.html
│   ├── popup.js
│   └── popup.css
├── lib/
│   ├── browser-polyfill.js     # Cross-browser API normalization
│   ├── tesseract.min.js        # Tesseract.js v5 (bundled)
│   ├── worker.min.js
│   └── ...                     # WASM + trained data
├── icons/
├── build.sh                    # Multi-browser build script
├── web-ext-config.js           # Firefox web-ext config
└── package.json
```

---

## 🔐 Permissions

| Permission | Why it's needed |
|---|---|
| `activeTab` | Capture the current tab for area selection |
| `contextMenus` | Add the right-click "Extract text" menu item |
| `storage` | Save extraction history and settings locally |
| `clipboardRead` | Paste images from clipboard into the popup |

---

## 🌍 Publishing

### Chrome Web Store
1. `npm run build:chrome`
2. Upload `dist/snaptext-chrome.zip` → [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole)

### Firefox Add-ons (AMO)
1. `npm run build:firefox`
2. Upload `dist/snaptext-firefox.zip` → [AMO Developer Hub](https://addons.mozilla.org/developers/)

### Safari (App Store)
1. `npm run build:safari`
2. Run the `xcrun safari-web-extension-converter` (see [Installation → Safari](#safari))
3. Configure signing in Xcode and archive
4. Submit via App Store Connect

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. **Fork** this repository
2. **Create a branch**: `git checkout -b feature/my-feature`
3. **Make your changes** and add tests if applicable
4. **Commit**: `git commit -m "feat: add my feature"`
5. **Push**: `git push origin feature/my-feature`
6. **Open a Pull Request** — describe what you changed and why

### Ideas for contributions
- 🌐 Additional language support (Tesseract trained data)
- ✂️ PDF page OCR
- 🖼️ Image preprocessing (contrast, sharpen) for better accuracy
- 🧪 Unit / integration tests
- 🌏 Translations / i18n

Please follow the [Conventional Commits](https://www.conventionalcommits.org/) style for commit messages.

---

## ⚙️ Tech Stack

- **[Tesseract.js v5](https://github.com/naptha/tesseract.js)** — WASM OCR, runs entirely in-browser
- **Manifest V3** — latest extension API standard
- **Cross-browser polyfill** — unified `browser.*` API across Chrome, Firefox, Safari
- English language data bundled; extensible to 100+ languages

---

## 📄 License

[MIT](LICENSE) © 2026 dalegorithm53-pl
