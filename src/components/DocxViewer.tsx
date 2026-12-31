import { useEffect, useState } from 'preact/hooks';
import { BabyGoat } from './BabyGoat.tsx';

interface DocxViewerProps {
  blob: Blob;
  filename: string;
}

export function DocxViewer({ blob, filename }: DocxViewerProps) {
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const [mammothMod, dompurifyMod] = await Promise.all([
          import('mammoth'),
          import('dompurify'),
        ]);
        const mammoth = mammothMod.default ?? mammothMod;
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const clean = dompurifyMod.default.sanitize(result.value);
        if (!cancelled) {
          setHtml(clean);
          setWarnings(
            result.messages
              .filter((m) => m.type === 'warning')
              .slice(0, 3)
              .map((m) => m.message)
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not open Word document.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [blob]);

  if (loading) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="reading" />
        <strong>Reading {filename}...</strong>
        <p>Turning Word pages into cozy HTML right on your device.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="confused" />
        <strong>Couldn't open this .docx</strong>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {warnings.length > 0 && (
        <div class="status-pill status-warn no-print">
          <span>Note: {warnings[0]}</span>
        </div>
      )}
      <div class="editor-surface">
        <article
          class="doc-prose"
          // Strictly sanitized via DOMPurify.sanitize() above
          dangerouslySetInnerHTML={{ __html: html || '<p><em>Empty document.</em></p>' }}
        />
      </div>
    </div>
  );
}
