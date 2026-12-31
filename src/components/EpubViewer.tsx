import { useEffect, useState } from 'preact/hooks';
import { BabyGoat } from './BabyGoat.tsx';
import { gentleTap } from '../utils/haptics.ts';

interface EpubViewerProps {
  blob: Blob;
  filename: string;
}

interface EpubChapter {
  title: string;
  html: string;
}

function resolveZipPath(baseDir: string, relative: string): string {
  const cleanRel = relative.split('#')[0];
  const combined = baseDir ? `${baseDir}/${cleanRel}` : cleanRel;
  const parts = combined.split('/');
  const resolved: string[] = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') resolved.pop();
    else resolved.push(p);
  }
  return resolved.join('/');
}

export function EpubViewer({ blob, filename }: EpubViewerProps) {
  const [bookTitle, setBookTitle] = useState(filename);
  const [chapters, setChapters] = useState<EpubChapter[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const [JSZipMod, dompurifyMod] = await Promise.all([
          import('jszip'),
          import('dompurify'),
        ]);
        const DOMPurify = dompurifyMod.default;
        const zip = await JSZipMod.default.loadAsync(blob);

        const containerFile = zip.file('META-INF/container.xml');
        if (!containerFile) {
          throw new Error('Missing META-INF/container.xml — not a valid EPUB archive.');
        }

        const parser = new DOMParser();
        const containerXml = await containerFile.async('string');
        const containerDoc = parser.parseFromString(containerXml, 'application/xml');
        const rootfileEl = containerDoc.querySelector('rootfile');
        const opfPath = rootfileEl?.getAttribute('full-path');
        if (!opfPath) {
          throw new Error('Could not locate OPF package manifest in EPUB.');
        }

        const opfFile = zip.file(opfPath);
        if (!opfFile) {
          throw new Error(`Missing package file: ${opfPath}`);
        }

        const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
        const opfXml = await opfFile.async('string');
        const opfDoc = parser.parseFromString(opfXml, 'application/xml');

        const titleEl = opfDoc.querySelector('title');
        const detectedTitle = titleEl?.textContent?.trim() || filename;

        const manifest = new Map<string, { href: string; mediaType: string }>();
        opfDoc.querySelectorAll('manifest > item').forEach((item) => {
          const id = item.getAttribute('id');
          const href = item.getAttribute('href');
          const mediaType = item.getAttribute('media-type') ?? '';
          if (id && href) manifest.set(id, { href, mediaType });
        });

        const spineIds: string[] = [];
        opfDoc.querySelectorAll('spine > itemref').forEach((ref) => {
          const idref = ref.getAttribute('idref');
          if (idref) spineIds.push(idref);
        });

        const loaded: EpubChapter[] = [];
        for (let i = 0; i < spineIds.length; i++) {
          const entry = manifest.get(spineIds[i]);
          if (!entry) continue;
          const chapterPath = resolveZipPath(opfDir, decodeURIComponent(entry.href));
          const chFile = zip.file(chapterPath);
          if (!chFile) continue;

          const rawHtml = await chFile.async('string');
          const chDoc = parser.parseFromString(rawHtml, 'text/html');
          const heading =
            chDoc.querySelector('h1, h2, h3, title')?.textContent?.trim() ||
            `Chapter ${i + 1}`;
          const bodyHtml = chDoc.body?.innerHTML || rawHtml;
          const cleanHtml = DOMPurify.sanitize(bodyHtml, {
            FORBID_TAGS: ['script', 'iframe', 'object', 'embed'],
          });
          loaded.push({ title: heading, html: cleanHtml });
        }

        if (!cancelled) {
          setBookTitle(detectedTitle);
          setChapters(loaded);
          setActiveIdx(0);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not open EPUB.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [blob, filename]);

  if (loading) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="reading" />
        <strong>Opening {filename}...</strong>
        <p>Unfolding chapters gently right on your phone.</p>
      </div>
    );
  }

  if (error || chapters.length === 0) {
    return (
      <div class="plush-card center-state">
        <BabyGoat state="confused" />
        <strong>Couldn't read this EPUB</strong>
        <p>{error ?? 'No readable chapters were found.'}</p>
      </div>
    );
  }

  const chapter = chapters[activeIdx];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div class="toolbar">
        <button
          type="button"
          class="chip-toggle"
          disabled={activeIdx <= 0}
          onClick={() => {
            gentleTap();
            setActiveIdx((i) => Math.max(0, i - 1));
          }}
        >
          ← Prev
        </button>
        <select
          class="chip-toggle"
          style={{ maxWidth: '240px' }}
          value={activeIdx}
          aria-label="Select chapter"
          onChange={(e) => {
            gentleTap();
            setActiveIdx(Number((e.currentTarget as HTMLSelectElement).value));
          }}
        >
          {chapters.map((ch, idx) => (
            <option key={idx} value={idx}>
              {idx + 1}. {ch.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          class="chip-toggle"
          disabled={activeIdx >= chapters.length - 1}
          onClick={() => {
            gentleTap();
            setActiveIdx((i) => Math.min(chapters.length - 1, i + 1));
          }}
        >
          Next →
        </button>
        <div class="toolbar-spacer" />
        <span class="toolbar-stat">{bookTitle}</span>
      </div>

      <div class="editor-surface">
        <article
          class="doc-prose"
          style={{ maxWidth: '68ch', margin: '0 auto', width: '100%' }}
          // Strictly sanitized via DOMPurify.sanitize() above
          dangerouslySetInnerHTML={{ __html: chapter.html }}
        />
      </div>
    </div>
  );
}
