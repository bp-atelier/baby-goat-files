import { useMemo } from 'preact/hooks';

interface ReadOnlyCodeViewerProps {
  content: string;
}

export function ReadOnlyCodeViewer({ content }: ReadOnlyCodeViewerProps) {
  const lines = useMemo(() => content.replace(/\r\n/g, '\n').split('\n'), [content]);

  return (
    <div class="editor-surface">
      <div class="code-viewer" role="region" aria-label="Read-only source code viewer">
        <div class="code-line-nums" aria-hidden="true">
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <pre class="code-content">{content}</pre>
      </div>
    </div>
  );
}
