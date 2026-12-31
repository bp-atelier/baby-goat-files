export type FileViewerKind =
  | 'edit'
  | 'pdf'
  | 'docx'
  | 'spreadsheet'
  | 'zip'
  | 'epub'
  | 'image'
  | 'code-readonly'
  | 'unknown';

export type BadgeTone = 'matcha' | 'butter' | 'blush' | 'lavender' | 'sky' | 'neutral';

export interface FormatInfo {
  ext: string;
  label: string;
  kind: FileViewerKind;
  tone: BadgeTone;
  mime: string;
  description: string;
}

export interface NewFileTemplate {
  id: string;
  name: string;
  ext: string;
  label: string;
  tone: BadgeTone;
  description: string;
  content: string;
}

export const EDITABLE_EXTS = new Set([
  'txt',
  'md',
  'markdown',
  'csv',
  'tsv',
  'json',
  'xml',
  'yaml',
  'yml',
  'html',
  'htm',
  'css',
  'js',
  'mjs',
  'ts',
  'sql',
  'log',
  'ini',
  'cfg',
  'conf',
  'env',
  'srt',
  'vtt',
  'toml',
]);

export const READONLY_CODE_EXTS = new Set([
  'py',
  'c',
  'h',
  'cpp',
  'hpp',
  'cc',
  'java',
  'kt',
  'go',
  'rs',
  'rb',
  'php',
  'sh',
  'bash',
  'zsh',
  'ps1',
  'swift',
  'r',
  'lua',
  'dart',
  'scala',
  'tsx',
  'jsx',
]);

export const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'avif']);

export const SPREADSHEET_EXTS = new Set(['xlsx', 'xls', 'ods', 'csv', 'tsv']);

export function getExtension(filename: string): string {
  const clean = filename.trim();
  const dot = clean.lastIndexOf('.');
  if (dot <= 0 || dot === clean.length - 1) return '';
  return clean.slice(dot + 1).toLowerCase();
}

export function classifyFile(filename: string, mime = ''): FormatInfo {
  const ext = getExtension(filename);
  const lowerMime = mime.toLowerCase();

  if (ext === 'pdf' || lowerMime === 'application/pdf') {
    return { ext: 'pdf', label: 'PDF', kind: 'pdf', tone: 'blush', mime: 'application/pdf', description: 'PDF Document' };
  }
  if (ext === 'docx' || lowerMime.includes('wordprocessingml')) {
    return {
      ext: 'docx',
      label: 'DOCX',
      kind: 'docx',
      tone: 'sky',
      mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      description: 'Word Document',
    };
  }
  if (ext === 'epub' || lowerMime === 'application/epub+zip') {
    return {
      ext: 'epub',
      label: 'EPUB',
      kind: 'epub',
      tone: 'lavender',
      mime: 'application/epub+zip',
      description: 'E-Book',
    };
  }
  if (ext === 'zip' || lowerMime === 'application/zip' || lowerMime === 'application/x-zip-compressed') {
    return { ext: 'zip', label: 'ZIP', kind: 'zip', tone: 'butter', mime: 'application/zip', description: 'Archive' };
  }
  if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') {
    return {
      ext,
      label: ext.toUpperCase(),
      kind: 'spreadsheet',
      tone: 'matcha',
      mime: mime || 'application/octet-stream',
      description: 'Spreadsheet',
    };
  }
  if (IMAGE_EXTS.has(ext) || lowerMime.startsWith('image/')) {
    const label = (ext || lowerMime.split('/')[1] || 'IMG').toUpperCase().slice(0, 4);
    return { ext: ext || 'png', label, kind: 'image', tone: 'blush', mime: mime || 'image/png', description: 'Image' };
  }
  if (ext === 'md' || ext === 'markdown') {
    return { ext: 'md', label: 'MD', kind: 'edit', tone: 'matcha', mime: 'text/markdown', description: 'Markdown Note' };
  }
  if (ext === 'json') {
    return { ext: 'json', label: 'JSON', kind: 'edit', tone: 'butter', mime: 'application/json', description: 'JSON Data' };
  }
  if (ext === 'csv' || ext === 'tsv') {
    return {
      ext,
      label: ext.toUpperCase(),
      kind: 'edit',
      tone: 'matcha',
      mime: ext === 'csv' ? 'text/csv' : 'text/tab-separated-values',
      description: ext === 'csv' ? 'CSV Table' : 'TSV Table',
    };
  }
  if (ext === 'html' || ext === 'htm') {
    return { ext: 'html', label: 'HTML', kind: 'edit', tone: 'sky', mime: 'text/html', description: 'HTML Page' };
  }
  if (ext === 'srt') {
    return { ext: 'srt', label: 'SRT', kind: 'edit', tone: 'lavender', mime: 'text/plain', description: 'Subtitles' };
  }
  if (EDITABLE_EXTS.has(ext) || lowerMime.startsWith('text/')) {
    const label = (ext || 'TXT').toUpperCase().slice(0, 4);
    return { ext: ext || 'txt', label, kind: 'edit', tone: ext === 'log' ? 'neutral' : 'butter', mime: mime || 'text/plain', description: 'Text File' };
  }
  if (READONLY_CODE_EXTS.has(ext)) {
    return {
      ext,
      label: ext.toUpperCase().slice(0, 4),
      kind: 'code-readonly',
      tone: 'sky',
      mime: mime || 'text/plain',
      description: 'Source Code',
    };
  }
  return {
    ext: ext || 'file',
    label: (ext || 'FILE').toUpperCase().slice(0, 4),
    kind: 'unknown',
    tone: 'neutral',
    mime: mime || 'application/octet-stream',
    description: 'Unsupported Format',
  };
}

export const NEW_FILE_TEMPLATES: NewFileTemplate[] = [
  {
    id: 'md',
    name: 'cozy-note.md',
    ext: 'md',
    label: 'MD',
    tone: 'matcha',
    description: 'Markdown note with headings & checklist',
    content: `# Cozy Note

A quiet little note tucked away on your phone.

## Today's Nibbles
- [ ] Sip something warm
- [ ] Jot down one good thought
- [ ] Download anything you want to keep forever
`,
  },
  {
    id: 'txt',
    name: 'scratchpad.txt',
    ext: 'txt',
    label: 'TXT',
    tone: 'butter',
    description: 'Plain text scratchpad',
    content: '',
  },
  {
    id: 'json',
    name: 'data.json',
    ext: 'json',
    label: 'JSON',
    tone: 'butter',
    description: 'Structured JSON with validator & tree view',
    content: `{
  "app": "Baby Goat Files",
  "mood": "plush",
  "offline": true,
  "snacks": ["clover", "oats", "paper corners"]
}
`,
  },
  {
    id: 'csv',
    name: 'table.csv',
    ext: 'csv',
    label: 'CSV',
    tone: 'matcha',
    description: 'Comma-separated rows & table preview',
    content: `item,category,status
Warm blanket,cozy,ready
Fresh oats,snack,stocked
Pocket note,writing,open
`,
  },
  {
    id: 'html',
    name: 'page.html',
    ext: 'html',
    label: 'HTML',
    tone: 'sky',
    description: 'HTML page with sandboxed safe preview',
    content: `<!doctype html>
<html>
  <head>
    <style>
      body { font-family: system-ui, sans-serif; padding: 24px; color: #4A403A; background: #FAF6F0; }
      .card { background: #FFFDFA; padding: 20px; border-radius: 18px; border: 1px solid #E8DFD3; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Hello from the sandbox!</h1>
      <p>Scripts are safely disabled inside Baby Goat Files.</p>
    </div>
  </body>
</html>
`,
  },
  {
    id: 'srt',
    name: 'captions.srt',
    ext: 'srt',
    label: 'SRT',
    tone: 'lavender',
    description: 'Subtitles with timestamp format checker',
    content: `1
00:00:01,000 --> 00:00:04,200
Hello little baby goat!

2
00:00:04,800 --> 00:00:08,500
Ready to nibble through some files?
`,
  },
  {
    id: 'yaml',
    name: 'config.yaml',
    ext: 'yaml',
    label: 'YAML',
    tone: 'neutral',
    description: 'Clean YAML configuration file',
    content: `name: baby-goat-files
offline: true
cozy:
  theme: oat-milk
  paper: dot-grid
`,
  },
  {
    id: 'log',
    name: 'notes.log',
    ext: 'log',
    label: 'LOG',
    tone: 'neutral',
    description: 'Timestamped log or journal entries',
    content: `[2026-12-31 09:00:00] INFO  Woke up on the warm linen blanket
[2026-12-31 09:05:12] INFO  All files staying safely on-device
`,
  },
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let val = bytes / 1024;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${val < 10 ? val.toFixed(1) : Math.round(val)} ${units[i]}`;
}

export function formatRelativeTime(timestamp: number): string {
  const diff = Math.max(0, Date.now() - timestamp);
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
