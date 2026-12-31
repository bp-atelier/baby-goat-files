import { useEffect, useState } from 'preact/hooks';
import type JSZip from 'jszip';
import { BabyGoat } from './BabyGoat.tsx';
import { classifyFile, formatBytes } from '../utils/formats.ts';
import { gentleTap } from '../utils/haptics.ts';
import { downloadBlob } from '../utils/share.ts';

interface ZipViewerProps {
  blob: Blob;
  filename: string;
}

interface ZipEntry {
  path: string;
  size: number;
  dir: boolean;
}

interface EntryPreview {
  path: string;
  type: 'text' | 'image' | 'unsupported';
  text?: string;
  imageUrl?: string;
  blob: Blob;
}

export function ZipViewer({ blob, filename }: ZipViewerProps) {
  const [zipRef, setZipRef] = useState<JSZip | null>(null);
  const [entries, setEntries] = useState<ZipEntry[]>([]);
  const [preview, setPreview] = useState<EntryPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPreview(null);

    (async () => {
      try {
        const JSZipMod = await import('jszip');
        const zip = await JSZipMod.default.loadAsync(blob);
        const list: ZipEntry[] = [];
        zip.forEach((relPath, obj) => {
          const internal = obj as unknown as { _data?: { uncompressedSize?: number } };
          list.push({
            path: relPath,
            dir: obj.dir,
            size: internal._data?.uncompressedSize ?? 0,
          });
        });
        list.sort((a, b) => a.path.localeCompare(b.path));
        if (!cancelled) {
          setZipRef(zip);
          setEntries(list);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not inspect ZIP archive.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [blob]);

  useEffect(() => {
    return () => {
      if (preview?.imageUrl) URL.revokeObjectURL(preview.imageUrl);
    };
  }, [preview]);

  const handleOpenEntry = async (entry: ZipEntry) => {
    if (!zipRef || entry.dir) return;
    gentleTap();
    const obj = zipRef.file(entry.path);
    if (!obj) return;
    const info = classifyFile(entry.path);
    const entryBlob = await obj.async('blob');

    if (info.kind === 'image') {
      const imageUrl = URL.createObjectURL(entryBlob);
      setPreview({ path: entry.path, type: 'image', imageUrl, blob: entryBlob });
      return;
    }

    if (info.kind === 'edit' || info.kind === 'code-readonly') {
      const text = await obj.async('string');
      setPreview({ path: entry.path, type: 'text', text, blob: entryBlob });
      return;
    }

    setPreview({ path: entry.path, type: 'unsupported', blob: entryBlob });
  };

  if (loading) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="loading" />
        <strong>Peeking inside {filename}...</strong>
        <p>Listing files without cluttering your Downloads.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="confused" />
        <strong>Couldn't peek inside this ZIP</strong>
        <p>{error}</p>
      </div>
    );
  }

  const fileEntries = entries.filter((e) => !e.dir);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div class="toolbar">
        {preview ? (
          <>
            <button
              type="button"
              class="chip-toggle"
              onClick={() => {
                gentleTap();
                setPreview(null);
              }}
            >
              ← Back to archive
            </button>
            <span class="toolbar-stat">{preview.path}</span>
            <div class="toolbar-spacer" />
            <button
              type="button"
              class="chip-toggle is-active"
              onClick={() => {
                gentleTap();
                const name = preview.path.split('/').pop() || 'extracted-file';
                downloadBlob(preview.blob, name);
              }}
            >
              Extract this file
            </button>
          </>
        ) : (
          <span class="toolbar-stat">{fileEntries.length} files inside archive</span>
        )}
      </div>

      <div class="editor-surface">
        {!preview && (
          <div class="zip-list">
            {fileEntries.map((entry) => {
              const info = classifyFile(entry.path);
              return (
                <button
                  key={entry.path}
                  type="button"
                  class="zip-row"
                  onClick={() => handleOpenEntry(entry)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span class={`badge-pill badge-${info.tone}`}>{info.label}</span>
                    <span
                      style={{
                        fontWeight: 700,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {entry.path}
                    </span>
                  </div>
                  <span style={{ color: 'var(--ink-muted)', fontSize: '0.8rem', flexShrink: 0 }}>
                    {formatBytes(entry.size)}
                  </span>
                </button>
              );
            })}
            {fileEntries.length === 0 && (
              <div class="center-state">
                <p>This archive is empty.</p>
              </div>
            )}
          </div>
        )}

        {preview?.type === 'image' && preview.imageUrl && (
          <img class="zip-preview-img" src={preview.imageUrl} alt={preview.path} />
        )}

        {preview?.type === 'text' && (
          <pre
            class="code-content"
            style={{
              padding: '18px 20px',
              whiteSpace: 'pre-wrap',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.85rem',
            }}
          >
            {preview.text}
          </pre>
        )}

        {preview?.type === 'unsupported' && (
          <div class="center-state">
            <BabyGoat state="confused" size={118} />
            <strong>Binary file inside archive</strong>
            <p>Tap "Extract this file" above if you'd like to download it directly.</p>
          </div>
        )}
      </div>
    </div>
  );
}
