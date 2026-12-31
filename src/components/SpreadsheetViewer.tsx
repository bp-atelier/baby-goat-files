import { useEffect, useMemo, useState } from 'preact/hooks';
import { BabyGoat } from './BabyGoat.tsx';
import { gentleTap } from '../utils/haptics.ts';
import { paginateRows } from '../utils/textTools.ts';

interface SpreadsheetViewerProps {
  blob: Blob;
  filename: string;
}

interface SheetData {
  name: string;
  rows: string[][];
}

const PAGE_SIZE = 100;

export function SpreadsheetViewer({ blob, filename }: SpreadsheetViewerProps) {
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [activeSheet, setActiveSheet] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const XLSX = await import('xlsx');
        const buf = await blob.arrayBuffer();
        const workbook = XLSX.read(buf, { type: 'array' });
        const parsed: SheetData[] = workbook.SheetNames.map((name) => {
          const ws = workbook.Sheets[name];
          const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
          const rows = rawRows.map((r) => r.map((cell) => String(cell ?? '')));
          return { name, rows };
        });
        if (!cancelled) {
          setSheets(parsed);
          setActiveSheet(0);
          setPage(1);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not parse spreadsheet.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [blob]);

  const current = sheets[activeSheet];
  const header = current?.rows[0] ?? [];
  const bodyRows = current?.rows.slice(1) ?? [];
  const colCount = useMemo(() => {
    const maxCols = Math.max(
      header.length,
      ...bodyRows.slice(0, 50).map((r) => r.length),
      0
    );
    return maxCols;
  }, [header, bodyRows]);

  const pageSlice = useMemo(
    () => paginateRows(bodyRows, page, PAGE_SIZE),
    [bodyRows, page]
  );

  if (loading) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="loading" />
        <strong>Sorting {filename}...</strong>
        <p>Loading the offline spreadsheet reader.</p>
      </div>
    );
  }

  if (error || !current) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="confused" />
        <strong>Couldn't read this spreadsheet</strong>
        <p>{error ?? 'No sheets found in this workbook.'}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div class="toolbar">
        <div class="sheet-tabs">
          {sheets.map((s, idx) => (
            <button
              key={s.name}
              type="button"
              class={`chip-toggle ${idx === activeSheet ? 'is-active' : ''}`}
              onClick={() => {
                gentleTap();
                setActiveSheet(idx);
                setPage(1);
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div class="toolbar-spacer" />
        <span class="toolbar-stat">
          {bodyRows.length} rows · {colCount} cols
        </span>
      </div>

      <div class="editor-surface">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th class="row-idx">#</th>
                {Array.from({ length: colCount }).map((_, cIdx) => (
                  <th key={cIdx}>{header[cIdx] || `Col ${cIdx + 1}`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageSlice.items.map((row, rIdx) => (
                <tr key={rIdx}>
                  <td class="row-idx">{pageSlice.startIndex + rIdx + 1}</td>
                  {Array.from({ length: colCount }).map((_, cIdx) => (
                    <td key={cIdx}>{row[cIdx] ?? ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pageSlice.totalPages > 1 && (
        <div class="toolbar">
          <button
            type="button"
            class="chip-toggle"
            disabled={pageSlice.page <= 1}
            onClick={() => {
              gentleTap();
              setPage((p) => Math.max(1, p - 1));
            }}
          >
            ← Prev 100
          </button>
          <span class="toolbar-stat">
            Rows {pageSlice.startIndex + 1}–{pageSlice.endIndex} of {bodyRows.length} (Page {pageSlice.page}/{pageSlice.totalPages})
          </span>
          <button
            type="button"
            class="chip-toggle"
            disabled={pageSlice.page >= pageSlice.totalPages}
            onClick={() => {
              gentleTap();
              setPage((p) => Math.min(pageSlice.totalPages, p + 1));
            }}
          >
            Next 100 →
          </button>
        </div>
      )}
    </div>
  );
}
