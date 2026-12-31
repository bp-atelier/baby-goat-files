export interface JsonValidationResult {
  valid: boolean;
  value?: unknown;
  error?: string;
}

export function validateJson(text: string): JsonValidationResult {
  if (!text.trim()) {
    return { valid: false, error: 'JSON is empty.' };
  }
  try {
    return { valid: true, value: JSON.parse(text) };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
    };
  }
}

export function formatJson(text: string, indent = 2): { ok: boolean; text: string; error?: string } {
  const res = validateJson(text);
  if (!res.valid) return { ok: false, text, error: res.error };
  return { ok: true, text: JSON.stringify(res.value, null, indent) + '\n' };
}

export function minifyJson(text: string): { ok: boolean; text: string; error?: string } {
  const res = validateJson(text);
  if (!res.valid) return { ok: false, text, error: res.error };
  return { ok: true, text: JSON.stringify(res.value) };
}

export interface SrtCheckResult {
  cueCount: number;
  issues: string[];
}

const SRT_ARROW_RE = /^\d{2}:\d{2}:\d{2},\d{3}\s+-->\s+\d{2}:\d{2}:\d{2},\d{3}/;

function srtTimeToMs(ts: string): number {
  const [hms, ms] = ts.split(',');
  const [h, m, s] = hms.split(':').map(Number);
  return ((h * 60 + m) * 60 + s) * 1000 + Number(ms);
}

export function checkSrtTimestamps(text: string): SrtCheckResult {
  const blocks = text
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n{2,}/)
    .filter((b) => b.trim().length > 0);

  const issues: string[] = [];
  let cueCount = 0;

  blocks.forEach((block, i) => {
    const lines = block.split('\n').map((l) => l.trim());
    const timingLine = SRT_ARROW_RE.test(lines[0] ?? '') ? lines[0] : lines[1];
    if (!timingLine || !SRT_ARROW_RE.test(timingLine)) {
      issues.push(`Block ${i + 1}: missing or invalid timestamp line (expected HH:MM:SS,mmm --> HH:MM:SS,mmm).`);
      return;
    }
    cueCount++;
    const [startRaw, endRaw] = timingLine.split('-->').map((s) => s.trim().split(/\s+/)[0]);
    const startMs = srtTimeToMs(startRaw);
    const endMs = srtTimeToMs(endRaw);
    if (endMs <= startMs) {
      issues.push(`Cue ${cueCount}: end time (${endRaw}) must be after start time (${startRaw}).`);
    }
  });

  return { cueCount, issues };
}

export function parseDelimitedText(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const input = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

export interface PageSlice<T> {
  items: T[];
  page: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

export function paginateRows<T>(rows: T[], page: number, pageSize = 100): PageSlice<T> {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(rows.length / safeSize));
  const clampedPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (clampedPage - 1) * safeSize;
  const endIndex = Math.min(rows.length, startIndex + safeSize);
  return {
    items: rows.slice(startIndex, endIndex),
    page: clampedPage,
    totalPages,
    startIndex,
    endIndex,
  };
}
