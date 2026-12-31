# Baby Goat Files — Technical Specification (`SPEC.md`)

**Version:** 1.0.0  
**Type:** Offline-First, Zero-Backend Mobile Progressive Web App (PWA)  
**Target Environment:** Mobile Browsers (Chrome Android, Safari iOS, Edge/Firefox Mobile) & Desktop Browsers  
**Core Philosophy:** *Build once, run forever.* Zero API keys, zero external servers, zero user accounts, zero tracking. 100% client-side execution.

---

## 1. Product Vision & Scope

**Baby Goat Files** is a cozy, squishy, tactile mobile file workbench designed to open, create, edit, and inspect "orphan" file formats that mobile operating systems do not natively handle well (e.g., `.md`, `.txt`, `.json`, `.csv`, `.srt`, `.log`, `.zip` peeking, and offline image OCR).

### Aesthetic & Persona
*   **Theme:** Mushy plush-toy baby goat sitting on a warm cream linen blanket.
*   **UI Feel:** Soft, pillowy, tactile rounded elements with subtle press-down animations and gentle haptics (`navigator.vibrate(10)` on supported devices).
*   **Mascot:** A simple, expressive inline SVG baby goat reacting to app states (sleeping, reading with glasses, balancing papers, holding a sealed envelope, puzzled).

---

## 2. Core Technical Constraints & Architecture Rules

AI agents building this application **MUST** adhere to these constraints to prevent bloat, breakage, and mobile browser crashes:

1.  **Zero Backend:** No API calls to external services (no Google Vision, no OCR.space, no auth, no cloud sync). Everything stays strictly in memory or IndexedDB/Cache API on the user's device.
2.  **Lazy-Loading Heavy Libraries:** The initial core bundle **must remain under 100 KB gzipped** so the app boots instantaneously on slow mobile networks. Heavy parsers (`PDF.js`, `SheetJS`, `mammoth.js`, `JSZip`, `Tesseract.js`, `exifr`) **MUST** be loaded dynamically (`import()`) or injected from a local/pinned vendor bundle *only* when the user opens a matching file type.
3.  **Mobile OS Quirks to Design Around:**
    *   **No Mobile `file_handlers`:** Do not rely on OS-level "Open With" associations on mobile. Use a prominent **"Pick File"** button (`<input type="file">`) + **Android Web Share Target** in `manifest.json` ("Share → Baby Goat Files").
    *   **No Guaranteed In-Place Overwrite:** iOS Safari does not fully support the File System Access API for overwriting files in place. The universal save flow **MUST** be: `Edit → Save / Download Copy` (via `<a download>` Blob URL) or `navigator.share()`.
    *   **iOS Storage Eviction:** Safari may evict IndexedDB/Cache after extended inactivity. Display a cozy, reassuring badge in the UI footer/home: *"Everything stays on your phone — download anything you want to keep forever."*
4.  **Performance Guardrails:**
    *   **Spreadsheets (`.csv`/`.xlsx`):** Never dump thousands of rows into the DOM at once. Paginate rows (e.g., `100 rows/page`).
    *   **Mobile OCR (`Tesseract.js`):** Before passing a high-res photo to Tesseract, downscale it on an offscreen `<canvas>` (max width `1600px`, grayscale/high contrast) to speed up processing by 3–5× and prevent OOM crashes.

---

## 3. Recommended Tech Stack

*   **Framework:** Vanilla JS + Web Components, or lightweight Preact/React + Vite (single-page static build).
*   **Styling:** Plain CSS with CSS Custom Properties (Design Tokens) or Tailwind CSS.
*   **Markdown Rendering:** `marked` (lightweight) + `DOMPurify` (sanitize HTML output).
*   **PDF Viewer:** `pdfjs-dist` (render to `<canvas>` with zoom & selectable text layer).
*   **PDF Export (from `.txt`/`.md`):** Native `window.print()` with clean `@media print` CSS (guarantees full emoji and non-Latin script support like Devanagari without massive font bundles).
*   **Word Viewer (`.docx`):** `mammoth.js` (convert to clean semantic HTML).
*   **Spreadsheet Viewer (`.xlsx`, `.xls`, `.ods`, `.csv`, `.tsv`):** `xlsx` (SheetJS) with pagination.
*   **Archive Peeker (`.zip`):** `jszip` (inspect file tree and preview text/image files inside without extracting to device Downloads).
*   **Image Metadata & EXIF:** `exifr` (lightweight EXIF/dimensions inspector).
*   **Offline OCR:** `tesseract.js` (lazy-load WASM + `eng.traineddata` on first tap of "Read Text (OCR)", then cache in Service Worker / IndexedDB).

---

## 4. Feature Matrix by File Format

### A. Create, Edit & Download (Instant Core)
Users can create a new file from a template picker, edit it with a comfortable mobile toolbar (Undo/Redo, Monospace/Sans toggle, Word Count, Wrap Lines), and download/share a copy.
*   **Plain Text & Notes:** `.txt`, `.md` (with live sanitized HTML preview toggle)
*   **Structured Data:** `.csv`, `.tsv`, `.json` (with pretty-print/minify & syntax validation), `.xml`, `.yaml`
*   **Web & Code:** `.html` (with sandboxed live preview toggle), `.css`, `.js`, `.sql`, `.log`, `.ini`
*   **Subtitles:** `.srt` (with basic timestamp formatting check)
*   **Export to PDF:** Available for `.txt` and `.md` via clean `@media print` stylesheet.

### B. Read / View-Only / Inspect (Lazy-Loaded)
*   **Documents:**
    *   `.pdf` → Canvas renderer with pinch/button zoom, page navigation, and text layer copy.
    *   `.docx` → Clean readable HTML via `mammoth.js`.
    *   `.xlsx` / `.xls` / `.ods` / `.csv` → Sheet tabs + paginated table view (`100 rows/page`).
    *   *(Optional V2)* `.epub` → Simple chapter-by-chapter vertical reader.
*   **Archives:**
    *   `.zip` → Tree/list viewer via `JSZip`. Tap any supported file inside (`.txt`, `.md`, `.json`, `.png`, etc.) to preview it immediately.
*   **Code & Web:**
    *   `.html` → Toggle between **Safe Preview** (`<iframe sandbox="">` with no scripts/same-origin access) and **Source Code**.
    *   `.json` → Toggle between **Raw Text** and **Collapsible Tree View**.
    *   `.py`, `.c`, `.cpp`, `.java`, `.sh`, etc. → Read-only viewer with line numbers and clean monospace styling.
*   **Images & OCR:**
    *   View `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.svg`.
    *   **Inspector Panel:** Dimensions (`W × H`), file size, MIME type, and basic EXIF metadata (camera, date taken, orientation) via `exifr`.
    *   **Read Text (OCR):** Button triggers lazy-load of `Tesseract.js` → downscales image on `<canvas>` → displays progress bar → outputs selectable, copyable, and downloadable `.txt` result.

---

## 5. Design System ("Baby Goat Plushie")

### Color Palette (CSS Variables)
```css
:root {
  /* Backgrounds */
  --bg-oat: #FAF6F0;         /* Warm Oat Milk main canvas */
  --bg-parchment: #F5EFE6;   /* Secondary surface / toolbar */
  --bg-cloud: #FFFDFA;       /* Cards, editor paper, modals */

  /* Borders & Shadows */
  --border-soft: #E8DFD3;    /* Squishy card borders */
  --shadow-plush: rgba(74, 64, 58, 0.08);

  /* Accents */
  --accent-matcha: #9EB89C;      /* Primary buttons, active tabs */
  --accent-matcha-dark: #829E80; /* Button bottom lip / pressed state */
  --accent-butter: #F0D39A;      /* Highlights, sticky tabs */
  --accent-blush: #EFC8C5;       /* Baby goat ears, soft badges, warnings */

  /* Typography */
  --ink-cocoa: #4A403A;      /* Primary text (never pure black) */
  --ink-muted: #8C7E74;      /* Secondary labels, placeholders */
}
```

### Typography
*   **UI & Headings:** Rounded friendly sans-serif (e.g., `Nunito`, `Quicksand`, or system rounded UI stack: `ui-rounded, system-ui, sans-serif`).
*   **Code / CSV / Logs:** Clean monospace (`ui-monospace, "Cascadia Code", "Fira Code", monospace`).

### Tactile Component Styling
*   **Border Radius:** `20px`–`28px` on cards and sheets; `999px` (pill) on buttons and format badges.
*   **Squishy Buttons:** Solid bottom border lip (`border-bottom: 4px solid var(--accent-matcha-dark)`) that transitions to `transform: translateY(2px); border-bottom-width: 2px;` on `:active`.
*   **Sticky-Tab File Badges:** Pastel color-coded pill labels for each extension (e.g., `MD`, `TXT`, `PDF`, `XLS`, `ZIP`, `OCR`).
*   **Editor Backgrounds:** Optional subtle CSS dot-grid or ruled notebook lines for `.txt` and `.md` mode.

### SVG Baby Goat Mascot States
Implement a single reusable `<BabyGoat state="..." />` SVG component supporting 5 states:
1.  `sleeping` — Empty state home screen. Slow breathing animation + floating `z Z`. Copy: *"No files nibbled yet—tap + to make one or pick a file."*
2.  `reading` — During OCR or deep file parsing. Wearing oversized round glasses, eyes drifting left-to-right. Copy: *"Reading carefully..."*
3.  `loading` — Opening heavy files (`.pdf`, `.xlsx`, `.zip`). Holding a wobbling stack of parchment papers.
4.  `saved` — After downloading/sharing a file. Holding a folded envelope with a blush heart seal. Toast: *"All tucked away!"*
5.  `confused` — Unsupported/corrupted file. Tiny `?` above stubby horns. Copy: *"Can't nibble this format yet, sorry!"*

---

## 6. PWA Configuration (`manifest.json` & Service Worker)

### `manifest.json` Requirements
*   `display`: `"standalone"`
*   `theme_color`: `"#FAF6F0"`
*   `background_color`: `"#FAF6F0"`
*   `icons`: `192x192`, `512x512`, and `maskable` icon featuring the plush baby goat.
*   **Android Web Share Target:**
    ```json
    "share_target": {
      "action": "/share-target",
      "method": "POST",
      "enctype": "multipart/form-data",
      "params": {
        "files": [
          {
            "name": "file",
            "accept": ["text/*", "application/json", "application/pdf", "application/zip", "image/*"]
          }
        ]
      }
    }
    ```

### Service Worker Caching Strategy
1.  **App Shell (Core HTML/CSS/JS/SVG/Manifest):** Cache-First (precached on install for instant offline boot).
2.  **Lazy-Loaded Viewer Libraries (`pdf.js`, `xlsx`, `mammoth`, `jszip`, `exifr`):** Stale-While-Revalidate or Cache-First on first request.
3.  **Tesseract OCR Model (`*.traineddata.gz` & WASM):** Cache explicitly *only after* the user taps "Read Text (OCR)" for the first time.
4.  **Share Target Intercept:** Handle `POST /share-target` inside the Service Worker `fetch` event, extract the `FormData` file, stash it temporarily in memory/Cache API, and redirect (`303`) to `/?shared=1` so the app opens it immediately.

---

## 7. Security Requirements

*   **HTML Preview Sandbox:** Any user-opened `.html` file **MUST** be rendered inside `<iframe sandbox="">` (strictly disallow scripts, forms, popups, and same-origin access).
*   **Markdown Sanitization:** All rendered Markdown **MUST** pass through `DOMPurify.sanitize()` before being inserted via `innerHTML`.
*   **No Eval / Dynamic Execution:** Never execute user `.js` or `.json` files via `eval()` or `new Function()`. Use `JSON.parse()` for JSON validation.

---

## 8. Implementation Phases for AI Agents

*   **Phase 1 — Core Shell & Plush Aesthetic:**
    *   Set up project structure, CSS design tokens, squishy button components, and the 5-state SVG `<BabyGoat />` mascot.
    *   Build the Home screen (Create New template sheet + Pick File button + iOS storage notice badge).
*   **Phase 2 — Plain-Text Editor & Download/Share Flow:**
    *   Implement the mobile-friendly editor for `.txt`, `.md`, `.csv`, `.json`, `.xml`, `.yaml`, `.html`, `.css`, `.js`, `.sql`, `.log`, `.ini`, `.srt`.
    *   Add `.md` sanitized preview, `.html` sandboxed preview, `.json` formatter/tree toggle, and `@media print` PDF export.
    *   Implement universal Save/Download Copy and `navigator.share()`.
*   **Phase 3 — Lazy-Loaded Document & Archive Viewers:**
    *   Wire up dynamic imports for `PDF.js`, `SheetJS` (paginated), `mammoth.js`, and `JSZip` archive peeker.
*   **Phase 4 — Image Lab & Offline OCR:**
    *   Implement image viewer + `exifr` metadata inspector.
    *   Add `<canvas>` downscaler + lazy-loaded `Tesseract.js` OCR with progress bar and downloadable `.txt` output.
*   **Phase 5 — PWA Polish:**
    *   Configure `manifest.json` (including `share_target`), icons, and offline-first Service Worker.