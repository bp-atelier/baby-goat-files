import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { BabyGoat } from './components/BabyGoat.tsx';
import { DocxViewer } from './components/DocxViewer.tsx';
import { EpubViewer } from './components/EpubViewer.tsx';
import { ImageViewer } from './components/ImageViewer.tsx';
import { PdfViewer } from './components/PdfViewer.tsx';
import { ReadOnlyCodeViewer } from './components/ReadOnlyCodeViewer.tsx';
import { SpreadsheetViewer } from './components/SpreadsheetViewer.tsx';
import { TextEditor } from './components/TextEditor.tsx';
import { ZipViewer } from './components/ZipViewer.tsx';
import {
  NEW_FILE_TEMPLATES,
  classifyFile,
  formatBytes,
  formatRelativeTime,
  getExtension,
  type FormatInfo,
  type NewFileTemplate,
} from './utils/formats.ts';
import { gentleTap } from './utils/haptics.ts';
import { shareOrDownloadFile } from './utils/share.ts';
import {
  clearAllDrafts,
  createDraftId,
  deleteDraft,
  getDraft,
  listDrafts,
  saveDraft,
  type DraftSummary,
} from './utils/storage.ts';

interface ActiveFile {
  id: string;
  name: string;
  mime: string;
  size: number;
  isText: boolean;
  textContent: string;
  blob: Blob | null;
  info: FormatInfo;
}

const THEME_KEY = 'bgf-theme';
const SHARE_CACHE_NAME = 'bgf-share-target';
const SHARE_CACHE_KEY = '/baby-goat-files/__shared_file__';

const SUPPORTED_BADGES = [
  { label: 'MD', tone: 'matcha' },
  { label: 'TXT', tone: 'butter' },
  { label: 'JSON', tone: 'butter' },
  { label: 'CSV', tone: 'matcha' },
  { label: 'HTML', tone: 'sky' },
  { label: 'SRT', tone: 'lavender' },
  { label: 'PDF', tone: 'blush' },
  { label: 'DOCX', tone: 'sky' },
  { label: 'XLSX', tone: 'matcha' },
  { label: 'EPUB', tone: 'lavender' },
  { label: 'ZIP', tone: 'butter' },
  { label: 'OCR', tone: 'blush' },
] as const;

export function App() {
  const [theme, setTheme] = useState<'oat' | 'night'>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'night' ? 'night' : 'oat';
    } catch {
      return 'oat';
    }
  });
  const [active, setActive] = useState<ActiveFile | null>(null);
  const [recent, setRecent] = useState<DraftSummary[]>([]);
  const [showNewSheet, setShowNewSheet] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState<{ msg: string; showGoat?: boolean } | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string, showGoat = false) => {
    setToast({ msg, showGoat });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Apply theme attribute & mobile theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', theme === 'night' ? '#1E1A17' : '#FAF6F0');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const refreshRecent = useCallback(async () => {
    try {
      const items = await listDrafts();
      setRecent(items);
    } catch {
      // IndexedDB unavailable in restricted contexts
    }
  }, []);

  useEffect(() => {
    void refreshRecent();
  }, [refreshRecent]);

  const openFileObject = useCallback(
    async (file: File | Blob, name: string, mime?: string) => {
      const safeMime = mime || file.type || '';
      const info = classifyFile(name, safeMime);
      const id = createDraftId();

      if (info.kind === 'edit' || info.kind === 'code-readonly') {
        const text = await file.text();
        const next: ActiveFile = {
          id,
          name,
          mime: info.mime,
          size: new Blob([text]).size,
          isText: true,
          textContent: text,
          blob: null,
          info,
        };
        setActive(next);
        try {
          await saveDraft({
            id,
            name,
            mime: info.mime,
            size: next.size,
            updatedAt: Date.now(),
            isText: true,
            textContent: text,
          });
          void refreshRecent();
        } catch {
          // Non-fatal
        }
        return;
      }

      const next: ActiveFile = {
        id,
        name,
        mime: info.mime,
        size: file.size,
        isText: false,
        textContent: '',
        blob: file,
        info,
      };
      setActive(next);
      try {
        await saveDraft({
          id,
          name,
          mime: info.mime,
          size: file.size,
          updatedAt: Date.now(),
          isText: false,
          blob: file,
        });
        void refreshRecent();
      } catch {
        // Non-fatal if file is too large for IndexedDB quota
      }
    },
    [refreshRecent]
  );

  // Pick up Android Web Share Target file stashed by Service Worker
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('shared') !== '1' || !('caches' in window)) return;

    (async () => {
      try {
        const cache = await caches.open(SHARE_CACHE_NAME);
        const res = await cache.match(SHARE_CACHE_KEY);
        if (!res) return;
        const filename = decodeURIComponent(res.headers.get('X-Shared-Filename') || 'shared-file');
        const mime = res.headers.get('Content-Type') || 'application/octet-stream';
        const blob = await res.blob();
        await cache.delete(SHARE_CACHE_KEY);
        window.history.replaceState({}, '', import.meta.env.BASE_URL);
        await openFileObject(blob, filename, mime);
        notify(`Opened shared file: ${filename}`);
      } catch {
        notify('Could not read the shared file.');
      }
    })();
  }, [openFileObject, notify]);

  const handlePickFile = () => {
    gentleTap();
    fileInputRef.current?.click();
  };

  const handleFileInputChange = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    await openFileObject(file, file.name, file.type);
  };

  const handleCreateFromTemplate = async (tpl: NewFileTemplate) => {
    gentleTap();
    setShowNewSheet(false);
    const id = createDraftId();
    const info = classifyFile(tpl.name);
    const size = new Blob([tpl.content]).size;
    const next: ActiveFile = {
      id,
      name: tpl.name,
      mime: info.mime,
      size,
      isText: true,
      textContent: tpl.content,
      blob: null,
      info,
    };
    setActive(next);
    try {
      await saveDraft({
        id,
        name: tpl.name,
        mime: info.mime,
        size,
        updatedAt: Date.now(),
        isText: true,
        textContent: tpl.content,
      });
      void refreshRecent();
    } catch {
      // Non-fatal
    }
  };

  const handleOpenRecent = async (summary: DraftSummary) => {
    gentleTap();
    try {
      const draft = await getDraft(summary.id);
      if (!draft) {
        notify('That draft is no longer stored.');
        void refreshRecent();
        return;
      }
      const info = classifyFile(draft.name, draft.mime);
      setActive({
        id: draft.id,
        name: draft.name,
        mime: draft.mime,
        size: draft.size,
        isText: draft.isText,
        textContent: draft.textContent ?? '',
        blob: draft.blob ?? null,
        info,
      });
    } catch {
      notify('Could not open saved draft.');
    }
  };

  const handleDeleteRecent = async (id: string) => {
    gentleTap();
    try {
      await deleteDraft(id);
      void refreshRecent();
      notify('Tossed from recent shelf.');
    } catch {
      notify('Could not delete draft.');
    }
  };

  const handleClearRecent = async () => {
    gentleTap();
    try {
      await clearAllDrafts();
      setRecent([]);
      notify('Cleared all local drafts.');
    } catch {
      notify('Could not clear drafts.');
    }
  };

  const scheduleDraftSave = (next: ActiveFile) => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await saveDraft({
          id: next.id,
          name: next.name,
          mime: next.mime,
          size: next.size,
          updatedAt: Date.now(),
          isText: next.isText,
          textContent: next.isText ? next.textContent : undefined,
          blob: !next.isText && next.blob ? next.blob : undefined,
        });
        void refreshRecent();
      } catch {
        // Ignore storage quota errors
      }
    }, 380);
  };

  const handleTextChange = (text: string) => {
    setActive((prev) => {
      if (!prev) return prev;
      const updated: ActiveFile = {
        ...prev,
        textContent: text,
        size: new Blob([text]).size,
      };
      scheduleDraftSave(updated);
      return updated;
    });
  };

  const handleRename = (newName: string) => {
    setActive((prev) => {
      if (!prev) return prev;
      const clean = newName.trim() || prev.name;
      const info = classifyFile(clean, prev.mime);
      const updated: ActiveFile = { ...prev, name: clean, info };
      scheduleDraftSave(updated);
      return updated;
    });
  };

  const handleSaveCopy = async () => {
    if (!active) return;
    gentleTap();
    const blob = active.isText
      ? new Blob([active.textContent], { type: `${active.mime};charset=utf-8` })
      : active.blob;
    if (!blob) return;

    const outcome = await shareOrDownloadFile(blob, active.name, active.mime);
    if (outcome !== 'cancelled') {
      setJustSaved(true);
      notify('All tucked away!', true);
      window.setTimeout(() => setJustSaved(false), 1800);
    }
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      await openFileObject(file, file.name, file.type);
    }
  };

  const activeExt = active ? getExtension(active.name) : '';

  return (
    <div
      class="app-shell"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragging) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        id="hidden-file-picker"
        type="file"
        class="sr-only"
        onChange={handleFileInputChange}
      />

      {/* Sticky cozy header */}
      <header class="app-header">
        <button
          type="button"
          id="btn-home-brand"
          class="brand-btn"
          onClick={() => {
            gentleTap();
            setActive(null);
          }}
        >
          <span class="brand-dot" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 180 156" fill="none">
              <ellipse cx="90" cy="84" rx="46" ry="38" fill="var(--goat-fur)" stroke="var(--goat-outline)" stroke-width="6" />
              <path d="M46 72c-18-4-28 8-24 18 4 8 18 8 26-2" fill="var(--goat-cheek)" stroke="var(--goat-outline)" stroke-width="5" />
              <path d="M134 72c18-4 28 8 24 18-4 8-18 8-26-2" fill="var(--goat-cheek)" stroke="var(--goat-outline)" stroke-width="5" />
              <circle cx="72" cy="80" r="6" fill="var(--goat-outline)" />
              <circle cx="108" cy="80" r="6" fill="var(--goat-outline)" />
              <path d="M84 94c0-3 12-3 12 0s-4 6-6 6-6-3-6-6z" fill="var(--goat-cheek)" />
            </svg>
          </span>
          <span>Baby Goat Files</span>
        </button>

        <div class="header-actions">
          <button
            type="button"
            id="btn-theme-toggle"
            class="btn-squish btn-secondary btn-sm"
            onClick={() => {
              gentleTap();
              setTheme((t) => (t === 'oat' ? 'night' : 'oat'));
            }}
            aria-label={theme === 'oat' ? 'Switch to Night Lamp dark mode' : 'Switch to Warm Oat light mode'}
            title={theme === 'oat' ? 'Night Lamp mode' : 'Warm Oat mode'}
          >
            {theme === 'oat' ? 'Night Lamp' : 'Warm Oat'}
          </button>

          {active && (
            <button
              type="button"
              id="btn-header-new"
              class="btn-squish btn-butter btn-sm"
              onClick={() => {
                gentleTap();
                setShowNewSheet(true);
              }}
            >
              + New
            </button>
          )}
        </div>
      </header>

      {/* HOME SCREEN */}
      {!active && (
        <main class="home-view">
          <section class={`plush-card hero-card ${isDragging ? 'is-dragging' : ''}`}>
            <BabyGoat state="sleeping" size={160} />
            <h1 class="hero-title">Cozy offline file workbench</h1>
            <p class="hero-subtitle">
              {recent.length === 0
                ? 'No files nibbled yet — tap + to make one or pick a file from your device.'
                : 'Open, edit, peek inside archives, or run offline OCR. Zero servers, zero tracking.'}
            </p>
            <div class="hero-cta-row">
              <button
                type="button"
                id="btn-new-file"
                class="btn-squish btn-primary"
                onClick={() => {
                  gentleTap();
                  setShowNewSheet(true);
                }}
              >
                + Create New
              </button>
              <button
                type="button"
                id="btn-pick-file"
                class="btn-squish btn-secondary"
                onClick={handlePickFile}
              >
                Pick File
              </button>
            </div>
            <p class="drop-hint">Tip: You can also drop any file right onto this blanket.</p>
          </section>

          {/* Supported Formats Shelf */}
          <div class="format-chips" aria-label="Supported file formats">
            {SUPPORTED_BADGES.map((b) => (
              <span key={b.label} class={`badge-pill badge-${b.tone}`}>
                {b.label}
              </span>
            ))}
          </div>

          {/* Recent Drafts Shelf */}
          {recent.length > 0 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div class="section-row">
                <h2 class="section-title">Recent on this device</h2>
                <button
                  type="button"
                  class="chip-toggle"
                  onClick={handleClearRecent}
                >
                  Clear all
                </button>
              </div>
              <div class="recent-list">
                {recent.map((item) => {
                  const info = classifyFile(item.name, item.mime);
                  return (
                    <div key={item.id} class="recent-item">
                      <button
                        type="button"
                        class="recent-open-btn"
                        onClick={() => handleOpenRecent(item)}
                      >
                        <span class={`badge-pill badge-${info.tone}`}>{info.label}</span>
                        <div class="recent-meta">
                          <span class="recent-name">{item.name}</span>
                          <span class="recent-sub">
                            {info.description} · {formatBytes(item.size)} · {formatRelativeTime(item.updatedAt)}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        class="recent-delete"
                        aria-label={`Remove ${item.name}`}
                        title="Remove from recent"
                        onClick={() => handleDeleteRecent(item.id)}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Reassuring iOS eviction badge */}
          <footer class="notice-badge">
            Everything stays on your phone — download anything you want to keep forever.
          </footer>
        </main>
      )}

      {/* ACTIVE FILE WORKSPACE */}
      {active && (
        <main class="workspace-view">
          <div class="file-header-bar no-print">
            <div class="file-title-group">
              <button
                type="button"
                id="btn-back-home"
                class="btn-squish btn-secondary btn-sm"
                onClick={() => {
                  gentleTap();
                  setActive(null);
                }}
              >
                ← Home
              </button>
              <span class={`badge-pill badge-${active.info.tone}`}>{active.info.label}</span>
              <input
                type="text"
                class="filename-input"
                value={active.name}
                aria-label="File name"
                onBlur={(e) => handleRename((e.currentTarget as HTMLInputElement).value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    (e.currentTarget as HTMLInputElement).blur();
                  }
                }}
              />
            </div>

            <div class="file-actions-group">
              <button
                type="button"
                id="btn-open-another"
                class="btn-squish btn-secondary btn-sm"
                onClick={handlePickFile}
              >
                Open File
              </button>
              <button
                type="button"
                id="btn-save-copy"
                class="btn-squish btn-primary btn-sm"
                onClick={handleSaveCopy}
              >
                {justSaved ? 'Tucked away!' : 'Save / Share'}
              </button>
            </div>
          </div>

          {active.info.kind === 'edit' && (
            <TextEditor
              filename={active.name}
              content={active.textContent}
              onChange={handleTextChange}
              onNotify={(msg) => notify(msg)}
            />
          )}

          {active.info.kind === 'code-readonly' && (
            <ReadOnlyCodeViewer content={active.textContent} />
          )}

          {active.info.kind === 'pdf' && active.blob && (
            <PdfViewer blob={active.blob} filename={active.name} />
          )}

          {active.info.kind === 'docx' && active.blob && (
            <DocxViewer blob={active.blob} filename={active.name} />
          )}

          {active.info.kind === 'spreadsheet' && active.blob && (
            <SpreadsheetViewer blob={active.blob} filename={active.name} />
          )}

          {active.info.kind === 'zip' && active.blob && (
            <ZipViewer blob={active.blob} filename={active.name} />
          )}

          {active.info.kind === 'epub' && active.blob && (
            <EpubViewer blob={active.blob} filename={active.name} />
          )}

          {active.info.kind === 'image' && active.blob && (
            <ImageViewer
              blob={active.blob}
              filename={active.name}
              mime={active.mime}
              onNotify={(msg) => notify(msg)}
            />
          )}

          {active.info.kind === 'unknown' && (
            <div class="plush-card center-state">
              <BabyGoat state="confused" size={160} />
              <strong>Can't nibble .{activeExt || 'this'} format yet, sorry!</strong>
              <p>
                {active.name} ({formatBytes(active.size)}). You can still download or share a copy above.
              </p>
            </div>
          )}

          <footer class="notice-badge no-print">
            Everything stays on your phone — download anything you want to keep forever.
          </footer>
        </main>
      )}

      {/* Create New Template Sheet */}
      {showNewSheet && (
        <div
          class="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-sheet-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewSheet(false);
          }}
        >
          <div class="sheet-card">
            <div class="sheet-header">
              <h2 id="new-sheet-title" class="sheet-title">
                Create a new file
              </h2>
              <button
                type="button"
                class="btn-squish btn-secondary btn-icon btn-sm"
                aria-label="Close"
                onClick={() => setShowNewSheet(false)}
              >
                ×
              </button>
            </div>
            <div class="template-grid">
              {NEW_FILE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  id={`tpl-${tpl.id}`}
                  class="template-btn"
                  onClick={() => handleCreateFromTemplate(tpl)}
                >
                  <span class={`badge-pill badge-${tpl.tone}`}>{tpl.label}</span>
                  <span class="template-name">{tpl.name}</span>
                  <span class="template-desc">{tpl.description}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cozy Toast */}
      {toast && (
        <div class="toast" role="status" aria-live="polite">
          {toast.showGoat && <BabyGoat state="saved" size={38} />}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
