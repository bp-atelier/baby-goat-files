# Baby Goat Files

**A cozy, offline-first file workbench that lives right on your phone.**

Phones are great at photos and messages, but terrible at everyday "orphan" files—`.md`, `.json`, `.csv`, `.srt`, `.log`, `.zip`, and random work attachments. Most apps either ask you to create an account, bury simple tools behind ads, or upload your files to a remote server just to read them. Baby Goat Files opens, edits, previews, and inspects them **100% locally** inside a warm, tactile plush workspace—with a tiny baby goat keeping you company.

## Why It Feels Cozy

Tap **+ Create New** to start from a clean template, or tap **Pick File** (or share straight from Android) to open almost anything in a blink. The initial core app stays under **30 KB gzipped** so it boots instantaneously even on slow mobile data—heavy viewers for PDF, Excel, Word, EPUB, ZIP, EXIF, and offline OCR only load the moment you actually need them.

No accounts. No API keys. No pop-ups. No cloud sync. Just a soft, squishy notebook-meets-file-bench built to run forever on your device.

## What's Inside

- **Instant Core Editor & Safe Previews:** Create and edit `.txt`, `.md` (sanitized live HTML preview via `marked` + `DOMPurify`), `.json` (validate, pretty-print, minify, and collapsible tree view), `.csv`/`.tsv`, `.html` (`<iframe sandbox="">` safe preview), `.xml`, `.yaml`, `.css`, `.js`, `.sql`, `.log`, `.ini`, and `.srt` (timestamp validator).
- **Comfort Writing Tools:** Undo/Redo, Sans/Mono font toggle, line wrap, word & character count, **Plain / Dot-Grid / Ruled** paper backgrounds, and clean `@media print` **Export PDF** with full emoji and non-Latin script support.
- **Lazy-Loaded Document & Archive Viewers:** Zero bloat on boot—loads only when opened:
  - **PDF** (`pdfjs-dist` canvas renderer with zoom, page navigation, and selectable text)
  - **Spreadsheets** (`xlsx` for `.xlsx`, `.xls`, `.ods`, `.csv`, `.tsv` with sheet tabs and `100 rows/page` pagination)
  - **Word Documents** (`mammoth` `.docx` → clean readable HTML)
  - **Archives** (`jszip` `.zip` peeker with inline text/image preview and single-file extraction)
  - **E-Books** (`.epub` chapter-by-chapter vertical reader)
  - **Read-Only Code** (`.py`, `.c`, `.cpp`, `.java`, `.sh`, etc. with line numbers)
- **Image Inspector & 100% Offline OCR:** View dimensions, file size, MIME type, and EXIF metadata via `exifr`. Tap **Read Text (OCR)** to lazy-load self-hosted `tesseract.js` WASM + English model (~2.8 MB, cached after first use) with automatic `<canvas>` downscaling (`max 1600px`, grayscale + contrast boost) and downloadable `.txt` output.
- **On-Device Drafts & Universal Save:** Auto-saves drafts locally to IndexedDB with delete/clear controls, and exports copies anywhere via native `navigator.share()` or `<a download>`.

### Little Details You'll Notice

- **5-State Baby Goat Mascot:** Inline SVG companion that reacts while sleeping on empty home, reading during OCR, balancing wobbling papers on heavy loads, holding a blush heart-sealed envelope on save, and looking puzzled on unknown formats.
- **Warm Oat & Night Lamp Themes:** Switch smoothly between Warm Oat Milk cream linen (`#faf6f0`) and cozy Night Lamp dark mode (`#1e1a17`).
- **Tactile Squishy UI:** Pillowy rounded buttons with soft bottom lips, press-down micro-animations, pastel extension pills, and gentle haptic feedback on supported phones.
- **History-Aware Navigation:** Pressing the phone Back button closes open sheets and files first before exiting cleanly.

## Zero-Friction Trust

- **100% local processing** — zero uploads, zero backend servers
- **Works offline** — installable PWA with Service Worker caching & Android Web Share Target
- **No accounts, no ads, no tracking, no API keys**
- **Strict safety sandboxing** — HTML previews run in `<iframe sandbox="">`, Markdown is sanitized with `DOMPurify`, and user scripts are never executed with `eval()`

## Made For Moments Like This

1. **Quick Markdown or JSON notes on the go:** Draft a checklist on dot-grid paper, flip to live preview, and export a clean PDF or `.md` copy with one tap.
2. **Peeking inside a ZIP or spreadsheet attachment:** Check what's inside a `.zip` archive or browse a `.xlsx` sheet without cluttering your Downloads folder.
3. **Pulling text from a photo offline:** Run local OCR on a receipt, whiteboard, or printed note—even on airplane mode—and copy or download the extracted `.txt`.

## Screenshot Walkthrough

![Warm Oat Milk home screen with sleeping Baby Goat mascot, Create New and Pick File buttons, and supported format pills](./01-hero.png)

![Markdown editor on cozy dot-grid paper with toolbar controls for preview, undo/redo, font, wrap, paper style, and PDF export](./02-core-flow.png)

![Sanitized live Markdown preview rendering headings, blockquotes, lists, checklists, and inline tags](./03-standout-feature.png)

![Cozy Night Lamp dark mode displaying the Markdown preview with muted matcha and warm cream tones](./04-theme-or-customization.png)

![Create a new file template sheet with sticky-tab pills for Markdown, TXT, JSON, CSV, HTML, and SRT](./05-payoff.png)
