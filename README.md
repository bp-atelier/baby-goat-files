# Baby Goat Files

> An offline-first, zero-backend mobile Progressive Web App (PWA) file workbench with a plush baby goat aesthetic.

**Zero API keys. Zero servers. Zero accounts. Zero tracking.** Everything executes 100% locally on your device.

## Features
- **Tactile Plush UI & 5-State Mascot:** Warm Oat Milk cream linen theme + optional **Night Lamp** dark mode, squishy rounded buttons, gentle haptics, and an inline SVG `<BabyGoat />` mascot (`sleeping`, `reading`, `loading`, `saved`, `confused`).
- **Instant Core Editor & Previews:** Create and edit `.txt`, `.md` (sanitized live preview), `.json` (validate/pretty/minify + collapsible tree view), `.csv`/`.tsv` (paginated table view), `.html` (`<iframe sandbox="">` safe preview), `.xml`, `.yaml`, `.css`, `.js`, `.sql`, `.log`, `.ini`, and `.srt` (timestamp validator). Includes Undo/Redo, Sans/Mono toggle, `Plain` / `Dot-Grid` / `Ruled` paper backgrounds, and `@media print` PDF export.
- **On-Device Drafts & Universal Save:** Auto-saves drafts to IndexedDB with delete/clear controls, and exports copies via `navigator.share()` or `<a download>`.
- **Lazy-Loaded Viewers (Zero Bloat on Boot):**
  - **PDF** (`pdfjs-dist` canvas renderer + zoom + selectable text layer)
  - **Spreadsheets** (`xlsx` for `.xlsx`, `.xls`, `.ods`, `.csv`, `.tsv` with sheet tabs & 100 rows/page pagination)
  - **Word Documents** (`mammoth` `.docx` → sanitized HTML)
  - **Archives** (`jszip` `.zip` peeker with inline text/image preview & single-file extract)
  - **E-Books** (`.epub` chapter-by-chapter reader powered by lazy `jszip` + `DOMPurify`)
  - **Read-Only Code** (`.py`, `.c`, `.cpp`, `.java`, `.sh`, etc. with line numbers)
- **Image Lab & 100% Offline OCR:** Inspect dimensions, file size, MIME type, and EXIF metadata (`exifr`). Run offline OCR via self-hosted `tesseract.js` + WASM + English `best_int` model (~2.8 MB, fetched only on first OCR tap) with `<canvas>` downscaling (`max 1600px`, grayscale + contrast boost).
- **PWA Ready:** Configured for GitHub Pages subpath `/baby-goat-files/` with `manifest.json`, Android Web Share Target (`POST /baby-goat-files/share-target`), and an offline-first Service Worker.

## Local Development

```bash
npm install
npm run dev
```

## Scripts
- `npm test` — Run Vitest unit tests
- `npm run build` — Copy self-hosted OCR assets, type-check, and build `dist/`
- `npm run check:bundle` — Verify the initial core JS+CSS bundle stays under `100 KB` gzipped
- `npm run preview` — Preview the production build under `/baby-goat-files/`

## Architecture
See [SPEC.md](./SPEC.md) for the complete technical specification.
