import { useEffect, useRef, useState } from 'preact/hooks';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { BabyGoat } from './BabyGoat.tsx';
import { gentleTap } from '../utils/haptics.ts';

interface PdfViewerProps {
  blob: Blob;
  filename: string;
}

export function PdfViewer({ blob, filename }: PdfViewerProps) {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadedDoc: PDFDocumentProxy | null = null;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const [pdfjs, workerUrlMod] = await Promise.all([
          import('pdfjs-dist'),
          import('pdfjs-dist/build/pdf.worker.mjs?url'),
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrlMod.default;
        const data = await blob.arrayBuffer();
        const task = pdfjs.getDocument({ data });
        loadedDoc = await task.promise;
        if (cancelled) {
          await loadedDoc.destroy();
          return;
        }
        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setPageNum(1);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not open PDF.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (loadedDoc) {
        void loadedDoc.destroy();
      }
    };
  }, [blob]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (cancelled || !canvasRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;

        // Lightweight selectable text layer overlay
        const textLayer = textLayerRef.current;
        if (textLayer && !cancelled) {
          textLayer.innerHTML = '';
          textLayer.style.width = `${Math.floor(viewport.width)}px`;
          textLayer.style.height = `${Math.floor(viewport.height)}px`;
          const textContent = await page.getTextContent();
          for (const item of textContent.items) {
            if (!('str' in item) || !item.str) continue;
            const span = document.createElement('span');
            span.textContent = item.str;
            const tx = item.transform;
            const fontSize = Math.hypot(tx[0], tx[1]) * scale;
            const x = tx[4] * scale;
            const y = viewport.height - tx[5] * scale - fontSize;
            span.style.left = `${x}px`;
            span.style.top = `${y}px`;
            span.style.fontSize = `${fontSize}px`;
            span.style.lineHeight = '1';
            textLayer.appendChild(span);
          }
        }
      } catch (err) {
        if (!cancelled && !(err instanceof Error && err.name === 'RenderingCancelledException')) {
          setError(err instanceof Error ? err.message : 'Could not render PDF page.');
        }
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNum, scale]);

  if (loading) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="loading" />
        <strong>Balancing {filename}...</strong>
        <p>Warming up the offline PDF viewer.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="confused" />
        <strong>Couldn't open this PDF</strong>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div class="toolbar no-print">
        <button
          type="button"
          class="chip-toggle"
          disabled={pageNum <= 1}
          onClick={() => {
            gentleTap();
            setPageNum((p) => Math.max(1, p - 1));
          }}
        >
          ← Prev
        </button>
        <span class="toolbar-stat">
          Page {pageNum} / {numPages}
        </span>
        <button
          type="button"
          class="chip-toggle"
          disabled={pageNum >= numPages}
          onClick={() => {
            gentleTap();
            setPageNum((p) => Math.min(numPages, p + 1));
          }}
        >
          Next →
        </button>
        <div class="toolbar-spacer" />
        <button
          type="button"
          class="chip-toggle"
          onClick={() => {
            gentleTap();
            setScale((s) => Math.max(0.6, Number((s - 0.2).toFixed(2))));
          }}
        >
          −
        </button>
        <span class="toolbar-stat">{Math.round(scale * 100)}%</span>
        <button
          type="button"
          class="chip-toggle"
          onClick={() => {
            gentleTap();
            setScale((s) => Math.min(2.6, Number((s + 0.2).toFixed(2))));
          }}
        >
          +
        </button>
      </div>

      <div class="editor-surface pdf-stage">
        <div class="pdf-page-wrap">
          <canvas ref={canvasRef} />
          <div ref={textLayerRef} class="pdf-text-layer" aria-label="Selectable PDF text" />
        </div>
      </div>
    </div>
  );
}
