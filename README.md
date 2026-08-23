# ⚡ clipflow — High-Performance Media Suite

> Clean, ultra-fast, privacy-first media downloader and preview engine for **Instagram** and **TikTok**. Built with vanilla Web APIs, IBM Plex Mono typography, and seamless dark-mode design.

![clipflow Preview](https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80)

---

## ✨ Features

- 🎯 **Full Platform Auto-Detection**: Instant zero-latency detection for Instagram (`Reels`, `Posts`, `Stories`, `Carousels`) and TikTok (`Videos`, `Shortlinks`, `Music`).
- 🎬 **In-App Media Player**: Play videos and preview streams directly in the browser before saving.
- 🎵 **Audio Master & Visualizer**: Interactive audio player with animated equalizer for standalone MP3 audio extraction.
- 📦 **Instagram Carousel ZIP Bundler**: Download all photos and videos from multi-slide Instagram posts as a single `.zip` file with real-time compression progress (powered by `JSZip`).
- 📸 **High-Res Frame Grabber**: Capture crystal clear screenshots directly from video frames into `.png` with 1 click.
- 📱 **QR Code Mobile Transfer**: Instant QR generation to scan and download media directly on your smartphone.
- 📋 **Hashtag Extractor**: 1-click copies all `#hashtags` from post captions for easy re-sharing.
- 📑 **Batch Multi-Link Queue**: Paste multiple URLs at once to process and download sequentially.
- 🕒 **Local Download History**: 100% private, client-side download log with quick re-download and stream link copy.
- ⌨️ **Power Keyboard Shortcuts**: Full hotkey support (`/` to focus, `Enter` to fetch, `Alt+A` for audio only, `Alt+H` for history, `?` for shortcuts).
- 🌙 **Modern Matte Dark Mode**: Ergonomic, battery-saving dark theme by default with light mode toggle.

---

## 🛠️ Tech Stack & Architecture

- **Frontend Core**: Vanilla ES Modules / Modern HTML5 & CSS3
- **Bundler & Dev Server**: [Vite](https://vitejs.dev/)
- **Zip Compression**: [JSZip](https://stuk.github.io/jszip/)
- **Typography**: [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono)
- **API Engine**: `api.saipulanuar.eu.org` (`/api/download/igdl` & `/api/download/ttdl`)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or pnpm / yarn

### Installation
```bash
# Clone the repository
git clone https://github.com/your-username/clipflow.git

# Navigate into project directory
cd clipflow

# Install dependencies
npm install

# Start local development server
npm run dev
```

### Production Build
```bash
# Build optimized static bundle
npm run build

# Preview production build locally
npm run preview
```

The optimized static assets will be output to the `dist/` directory, ready to deploy to **Vercel**, **Cloudflare Pages**, **Netlify**, or **GitHub Pages**.

---

## 🌐 API Reference

| Platform | Endpoint | Method | Parameter |
| :--- | :--- | :--- | :--- |
| **Instagram** | `https://api.saipulanuar.eu.org/api/download/igdl` | `GET` | `?url={INSTAGRAM_URL}` |
| **TikTok** | `https://api.saipulanuar.eu.org/api/download/ttdl` | `GET` | `?url={TIKTOK_URL}` |

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| <kbd>/</kbd> or <kbd>Ctrl+L</kbd> | Focus URL input bar |
| <kbd>Ctrl+V</kbd> | Paste clipboard link |
| <kbd>Enter</kbd> | Fetch &amp; parse media stream |
| <kbd>Esc</kbd> | Clear input or dismiss modals |
| <kbd>Alt+A</kbd> | Toggle *Audio Only* mode |
| <kbd>Alt+H</kbd> | Open Download History drawer |
| <kbd>?</kbd> | View keyboard shortcuts overlay |

---

## 🔒 Privacy & Zero Telemetry

- No user tracking, advertising cookies, or analytics scripts.
- Download history is stored exclusively in your browser's local storage (`localStorage`).
- Direct HTTPS stream transfers.

---

## 📄 License

Distributed under the **AGPL-3.0 License**. See `LICENSE` for more information.
