import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { countWords, getExtension } from '../utils/formats.ts';
import { gentleTap } from '../utils/haptics.ts';
import {
  checkSrtTimestamps,
  formatJson,
  minifyJson,
  paginateRows,
  parseDelimitedText,
  validateJson,
} from '../utils/textTools.ts';
import { JsonTree } from './JsonTree.tsx';

export type PaperStyle = 'plain' | 'dot-grid' | 'ruled';

interface TextEditorProps {
  filename: string;
  content: string;
  onChange: (next: string) => void;
  onNotify: (msg: string) => void;
}

const CODE_EXTS = new Set(['json', 'csv', 'tsv', 'xml', 'yaml', 'yml', 'html', 'htm', 'css', 'js', 'mjs', 'ts', 'sql', 'log', 'ini', 'cfg', 'conf', 'env', 'srt', 'vtt', 'toml']);
const PAPER_PREF_KEY = 'bgf-paper-style';

export function TextEditor({ filename, content, onChange, onNotify }: TextEditorProps) {
  const ext = getExtension(filename) || 'txt';
  const isMarkdown = ext === 'md' || ext === 'markdown';
  const isHtml = ext === 'html' || ext === 'htm';
  const isJson = ext === 'json';
  const isCsv = ext === 'csv' || ext === 'tsv';
  const isSrt = ext === 'srt';
  const isPaperDoc = ext === 'txt' || isMarkdown;

  const [mono, setMono] = useState(CODE_EXTS.has(ext));
  const [wrap, setWrap] = useState(true);
  const [paper, setPaper] = useState<PaperStyle>(() => {
    try {
      const saved = localStorage.getItem(PAPER_PREF_KEY);
      if (saved === 'plain' || saved === 'dot-grid' || saved === 'ruled') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'dot-grid';
  });
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [mdHtml, setMdHtml] = useState('');
  const [mdError, setMdError] = useState<string | null>(null);
  const [csvPage, setCsvPage] = useState(1);

  // Simple Undo/Redo history
  const historyRef = useRef<string[]>([content]);
  const indexRef = useRef<number>(0);
  const [historyTick, setHistoryTick] = useState(0);

  // Reset mode when switching files
  useEffect(() => {
    setMono(CODE_EXTS.has(ext));
    setMode('edit');
    setMdError(null);
    setCsvPage(1);
    historyRef.current = [content];
    indexRef.current = 0;
    setHistoryTick((t) => t + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filename]);

  // Lazy-load marked + DOMPurify only when Markdown preview is active
  useEffect(() => {
    if (!isMarkdown || mode !== 'preview') return;
    let cancelled = false;
    setMdError(null);
    (async () => {
      try {
        const [{ marked }, dompurifyMod] = await Promise.all([
          import('marked'),
          import('dompurify'),
        ]);
        const DOMPurify = dompurifyMod.default;
        const raw = await marked.parse(content, { breaks: true, gfm: true });
        const clean = DOMPurify.sanitize(raw);
        if (!cancelled) setMdHtml(clean);
      } catch (err) {
        if (!cancelled) {
          setMdError(err instanceof Error ? err.message : 'Could not load Markdown preview.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isMarkdown, mode, content]);

  const words = useMemo(() => countWords(content), [content]);
  const jsonResult = useMemo(() => (isJson ? validateJson(content) : null), [isJson, content]);
  const srtResult = useMemo(() => (isSrt ? checkSrtTimestamps(content) : null), [isSrt, content]);
  const csvData = useMemo(() => {
    if (!isCsv || mode !== 'preview') return null;
    const rows = parseDelimitedText(content, ext === 'tsv' ? '\t' : ',');
    return {
      header: rows[0] ?? [],
      body: rows.slice(1),
    };
  }, [isCsv, ext, content, mode]);

  const pushChange = (next: string) => {
    const sliced = historyRef.current.slice(0, indexRef.current + 1);
    sliced.push(next);
    if (sliced.length > 60) sliced.shift();
    historyRef.current = sliced;
    indexRef.current = sliced.length - 1;
    setHistoryTick((t) => t + 1);
    onChange(next);
  };

  const canUndo = historyTick >= 0 && indexRef.current > 0;
  const canRedo = historyTick >= 0 && indexRef.current < historyRef.current.length - 1;

  const handleUndo = () => {
    if (indexRef.current <= 0) return;
    gentleTap();
    indexRef.current -= 1;
    setHistoryTick((t) => t + 1);
    onChange(historyRef.current[indexRef.current]);
  };

  const handleRedo = () => {
    if (indexRef.current >= historyRef.current.length - 1) return;
    gentleTap();
    indexRef.current += 1;
    setHistoryTick((t) => t + 1);
    onChange(historyRef.current[indexRef.current]);
  };

  const cyclePaper = () => {
    gentleTap();
    const order: PaperStyle[] = ['dot-grid', 'ruled', 'plain'];
    const next = order[(order.indexOf(paper) + 1) % order.length];
    setPaper(next);
    try {
      localStorage.setItem(PAPER_PREF_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const handleFormatJson = () => {
    gentleTap();
    const res = formatJson(content);
    if (!res.ok) {
      onNotify(`JSON error: ${res.error}`);
      return;
    }
    pushChange(res.text);
    onNotify('Formatted JSON nicely!');
  };

  const handleMinifyJson = () => {
    gentleTap();
    const res = minifyJson(content);
    if (!res.ok) {
      onNotify(`JSON error: ${res.error}`);
      return;
    }
    pushChange(res.text);
    onNotify('Minified JSON!');
  };

  const handleExportPdf = async () => {
    gentleTap();
    if (isMarkdown && mode !== 'preview') {
      // Prepare sanitized HTML before printing
      const [{ marked }, dompurifyMod] = await Promise.all([
        import('marked'),
        import('dompurify'),
      ]);
      const raw = await marked.parse(content, { breaks: true, gfm: true });
      setMdHtml(dompurifyMod.default.sanitize(raw));
      setMode('preview');
      window.setTimeout(() => window.print(), 120);
      return;
    }
    window.print();
  };

  const hasPreview = isMarkdown || isHtml || isJson || isCsv;
  const csvSlice = csvData ? paginateRows(csvData.body, csvPage, 100) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
      {/* Mobile-friendly editor toolbar */}
      <div class="toolbar no-print" role="toolbar" aria-label="Editor tools">
        {hasPreview && (
          <>
            <button
              type="button"
              id="btn-mode-edit"
              class={`chip-toggle ${mode === 'edit' ? 'is-active' : ''}`}
              onClick={() => {
                gentleTap();
                setMode('edit');
              }}
            >
              Edit
            </button>
            <button
              type="button"
              id="btn-mode-preview"
              class={`chip-toggle ${mode === 'preview' ? 'is-active' : ''}`}
              onClick={() => {
                gentleTap();
                setMode('preview');
              }}
            >
              {isHtml ? 'Safe Preview' : isJson ? 'Tree View' : isCsv ? 'Table View' : 'Preview'}
            </button>
          </>
        )}

        {mode === 'edit' && (
          <>
            <button
              type="button"
              class="chip-toggle"
              onClick={handleUndo}
              disabled={!canUndo}
              title="Undo"
            >
              ↶ Undo
            </button>
            <button
              type="button"
              class="chip-toggle"
              onClick={handleRedo}
              disabled={!canRedo}
              title="Redo"
            >
              ↷ Redo
            </button>
            <button
              type="button"
              class={`chip-toggle ${mono ? 'is-active' : ''}`}
              onClick={() => {
                gentleTap();
                setMono((m) => !m);
              }}
            >
              {mono ? 'Mono' : 'Sans'}
            </button>
            <button
              type="button"
              class={`chip-toggle ${wrap ? 'is-active' : ''}`}
              onClick={() => {
                gentleTap();
                setWrap((w) => !w);
              }}
            >
              Wrap
            </button>
            {isPaperDoc && (
              <button
                type="button"
                id="btn-paper-style"
                class="chip-toggle"
                onClick={cyclePaper}
                title="Cycle paper background"
              >
                Paper: {paper === 'dot-grid' ? 'Dot-Grid' : paper === 'ruled' ? 'Ruled' : 'Plain'}
              </button>
            )}
          </>
        )}

        {isJson && (
          <>
            <button type="button" class="chip-toggle" onClick={handleFormatJson}>
              Pretty
            </button>
            <button type="button" class="chip-toggle" onClick={handleMinifyJson}>
              Minify
            </button>
          </>
        )}

        {isPaperDoc && (
          <button
            type="button"
            id="btn-export-pdf"
            class="chip-toggle"
            onClick={handleExportPdf}
          >
            Export PDF
          </button>
        )}

        <div class="toolbar-spacer" />
        <span class="toolbar-stat">
          {words} {words === 1 ? 'word' : 'words'} · {content.length} chars
        </span>
      </div>

      {/* Live validation badges for JSON and SRT */}
      {isJson && jsonResult && (
        <div class={`status-pill no-print ${jsonResult.valid ? 'status-ok' : 'status-warn'}`}>
          <span>{jsonResult.valid ? 'Valid JSON syntax' : `JSON syntax error: ${jsonResult.error}`}</span>
        </div>
      )}

      {isSrt && srtResult && (
        <div class={`status-pill no-print ${srtResult.issues.length === 0 ? 'status-ok' : 'status-warn'}`}>
          <span>
            {srtResult.issues.length === 0
              ? `SRT looks cozy — ${srtResult.cueCount} valid subtitle cues`
              : `${srtResult.issues.length} timing issue(s): ${srtResult.issues[0]}`}
          </span>
        </div>
      )}

      {/* Main Editor / Preview Surface */}
      <div class="editor-surface">
        {mode === 'edit' && (
          <textarea
            id="main-editor-textarea"
            class={`editor-textarea ${mono ? 'font-mono' : ''} ${isPaperDoc ? `paper-${paper}` : ''}`}
            value={content}
            onInput={(e) => pushChange((e.currentTarget as HTMLTextAreaElement).value)}
            spellcheck={!CODE_EXTS.has(ext)}
            style={{ whiteSpace: wrap ? 'pre-wrap' : 'pre' }}
            placeholder="Start typing something cozy..."
            aria-label={`Editor for ${filename}`}
          />
        )}

        {mode === 'preview' && isMarkdown && (
          mdError ? (
            <div class="status-pill status-warn" style={{ margin: '18px' }}>
              <span>Could not render Markdown preview: {mdError}</span>
            </div>
          ) : (
            <article
              class="doc-prose"
              // Output is strictly sanitized with DOMPurify.sanitize() above
              dangerouslySetInnerHTML={{ __html: mdHtml || '<p><em>Nothing written yet.</em></p>' }}
            />
          )
        )}

        {mode === 'preview' && isHtml && (
          <iframe
            class="html-sandbox-frame"
            sandbox=""
            title={`Sandboxed preview of ${filename}`}
            srcDoc={content}
          />
        )}

        {mode === 'preview' && isJson && (
          <div class="json-tree">
            {jsonResult?.valid ? (
              <JsonTree data={jsonResult.value} />
            ) : (
              <p style={{ color: 'var(--ink-muted)' }}>Fix the JSON syntax error to explore the tree view.</p>
            )}
          </div>
        )}

        {mode === 'preview' && isCsv && csvData && csvSlice && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="row-idx">#</th>
                    {csvData.header.map((col, idx) => (
                      <th key={idx}>{col || `Col ${idx + 1}`}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvSlice.items.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td class="row-idx">{csvSlice.startIndex + rIdx + 1}</td>
                      {csvData.header.map((_, cIdx) => (
                        <td key={cIdx}>{row[cIdx] ?? ''}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {csvSlice.totalPages > 1 && (
              <div class="toolbar no-print" style={{ margin: '0 10px 10px' }}>
                <button
                  type="button"
                  class="chip-toggle"
                  disabled={csvSlice.page <= 1}
                  onClick={() => setCsvPage((p) => Math.max(1, p - 1))}
                >
                  ← Prev
                </button>
                <span class="toolbar-stat">
                  Page {csvSlice.page} / {csvSlice.totalPages} ({csvData.body.length} rows)
                </span>
                <button
                  type="button"
                  class="chip-toggle"
                  disabled={csvSlice.page >= csvSlice.totalPages}
                  onClick={() => setCsvPage((p) => Math.min(csvSlice.totalPages, p + 1))}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
