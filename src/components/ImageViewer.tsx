import { useEffect, useState } from 'preact/hooks';
import { BabyGoat } from './BabyGoat.tsx';
import { formatBytes } from '../utils/formats.ts';
import { gentleTap } from '../utils/haptics.ts';
import { preprocessImageForOcr } from '../utils/imageTools.ts';
import { downloadText } from '../utils/share.ts';

interface ImageViewerProps {
  blob: Blob;
  filename: string;
  mime: string;
  onNotify: (msg: string) => void;
}

interface ExifInfo {
  camera?: string;
  dateTaken?: string;
  orientation?: string;
}

export function ImageViewer({ blob, filename, mime, onNotify }: ImageViewerProps) {
  const [imageUrl, setImageUrl] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [exif, setExif] = useState<ExifInfo>({});
  const [ocrState, setOcrState] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [ocrError, setOcrError] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    setImageUrl(url);
    setOcrState('idle');
    setOcrText('');
    setOcrProgress(0);
    setOcrStatus('');
    setOcrError(null);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  // Lazy-load exifr only when viewing an image
  useEffect(() => {
    let cancelled = false;
    setExif({});
    (async () => {
      try {
        const exifr = await import('exifr');
        const data = await exifr.parse(blob, {
          pick: ['Make', 'Model', 'DateTimeOriginal', 'Orientation'],
        });
        if (!data || cancelled) return;
        const camera = [data.Make, data.Model].filter(Boolean).join(' ').trim();
        const dateTaken =
          data.DateTimeOriginal instanceof Date
            ? data.DateTimeOriginal.toLocaleString()
            : data.DateTimeOriginal
              ? String(data.DateTimeOriginal)
              : undefined;
        setExif({
          camera: camera || undefined,
          dateTaken,
          orientation: data.Orientation ? String(data.Orientation) : undefined,
        });
      } catch {
        // Non-EXIF images (PNG, SVG, WebP, GIF) silently skip metadata
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [blob]);

  const handleRunOcr = async () => {
    gentleTap();
    setOcrState('running');
    setOcrProgress(0.05);
    setOcrStatus('Preparing image...');
    setOcrError(null);

    try {
      const canvas = await preprocessImageForOcr(blob);
      setOcrStatus('Waking up offline OCR engine...');
      setOcrProgress(0.15);

      const { createWorker } = await import('tesseract.js');
      const base = `${import.meta.env.BASE_URL}ocr`;
      const worker = await createWorker('eng', 1, {
        workerPath: `${base}/worker.min.js`,
        corePath: `${base}`,
        langPath: `${base}`,
        logger: (m) => {
          if (typeof m.progress === 'number') {
            setOcrProgress(Math.max(0.15, Math.min(1, m.progress)));
          }
          if (m.status) {
            setOcrStatus(m.status);
          }
        },
      });

      const result = await worker.recognize(canvas);
      await worker.terminate();

      setOcrText(result.data.text.trim());
      setOcrProgress(1);
      setOcrState('done');
      onNotify('Finished reading text offline!');
    } catch (err) {
      setOcrState('error');
      setOcrError(err instanceof Error ? err.message : 'OCR failed on this image.');
    }
  };

  const handleCopyText = async () => {
    gentleTap();
    try {
      await navigator.clipboard.writeText(ocrText);
      onNotify('Copied OCR text!');
    } catch {
      onNotify('Select the text box to copy manually.');
    }
  };

  const handleDownloadOcrTxt = () => {
    gentleTap();
    const baseName = filename.replace(/\.[^.]+$/, '') || 'image';
    downloadText(ocrText, `${baseName}-ocr.txt`, 'text/plain;charset=utf-8');
    onNotify('All tucked away!');
  };

  return (
    <div class="image-lab-grid">
      <div class="image-stage">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={filename}
            onLoad={(e) => {
              const img = e.currentTarget;
              setDims({ w: img.naturalWidth, h: img.naturalHeight });
            }}
          />
        )}
      </div>

      <aside class="plush-card inspector-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Image Inspector</h2>
          <span class="badge-pill badge-blush">EXIF</span>
        </div>

        <dl class="meta-grid" style={{ margin: 0 }}>
          <dt class="meta-key">Dimensions</dt>
          <dd class="meta-val" style={{ margin: 0 }}>
            {dims ? `${dims.w} × ${dims.h} px` : 'Reading...'}
          </dd>
          <dt class="meta-key">File Size</dt>
          <dd class="meta-val" style={{ margin: 0 }}>{formatBytes(blob.size)}</dd>
          <dt class="meta-key">MIME Type</dt>
          <dd class="meta-val" style={{ margin: 0 }}>{mime || blob.type || 'image'}</dd>
          {exif.camera && (
            <>
              <dt class="meta-key">Camera</dt>
              <dd class="meta-val" style={{ margin: 0 }}>{exif.camera}</dd>
            </>
          )}
          {exif.dateTaken && (
            <>
              <dt class="meta-key">Date Taken</dt>
              <dd class="meta-val" style={{ margin: 0 }}>{exif.dateTaken}</dd>
            </>
          )}
          {exif.orientation && (
            <>
              <dt class="meta-key">Orientation</dt>
              <dd class="meta-val" style={{ margin: 0 }}>{exif.orientation}</dd>
            </>
          )}
        </dl>

        <hr style={{ border: 'none', borderTop: '1.5px solid var(--border-soft)', margin: '2px 0' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            type="button"
            id="btn-read-ocr"
            class="btn-squish btn-primary"
            onClick={handleRunOcr}
            disabled={ocrState === 'running'}
          >
            {ocrState === 'running' ? 'Reading text...' : 'Read Text (OCR)'}
          </button>

          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
            100% offline. First tap loads the local English OCR model (~2.8 MB) and caches it on your device.
          </p>

          {ocrState === 'running' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
              <BabyGoat state="reading" size={110} />
              <div class="progress-track" style={{ width: '100%' }}>
                <div class="progress-fill" style={{ width: `${Math.round(ocrProgress * 100)}%` }} />
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', fontWeight: 700 }}>
                {ocrStatus || 'Reading carefully...'} ({Math.round(ocrProgress * 100)}%)
              </span>
            </div>
          )}

          {ocrState === 'error' && (
            <div class="status-pill status-warn">
              <span>{ocrError}</span>
            </div>
          )}

          {ocrState === 'done' && (
            <>
              <textarea
                class="ocr-output"
                value={ocrText}
                onInput={(e) => setOcrText((e.currentTarget as HTMLTextAreaElement).value)}
                placeholder="No text detected in this image."
                aria-label="Extracted OCR text"
              />
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" class="btn-squish btn-secondary btn-sm" onClick={handleCopyText}>
                  Copy Text
                </button>
                <button type="button" class="btn-squish btn-butter btn-sm" onClick={handleDownloadOcrTxt}>
                  Download .txt
                </button>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
