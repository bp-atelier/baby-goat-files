import { describe, expect, it } from 'vitest';
import { classifyFile, countWords, formatBytes, getExtension } from '../formats.ts';
import { computeDownscaledDimensions } from '../imageTools.ts';
import {
  checkSrtTimestamps,
  formatJson,
  minifyJson,
  paginateRows,
  parseDelimitedText,
  validateJson,
} from '../textTools.ts';

describe('formats utilities', () => {
  it('extracts lowercase extensions safely', () => {
    expect(getExtension('notes.MD')).toBe('md');
    expect(getExtension('.gitignore')).toBe('');
    expect(getExtension('archive.tar.gz')).toBe('gz');
  });

  it('classifies supported and unknown formats', () => {
    expect(classifyFile('guide.pdf').kind).toBe('pdf');
    expect(classifyFile('book.epub').kind).toBe('epub');
    expect(classifyFile('report.docx').kind).toBe('docx');
    expect(classifyFile('sheet.xlsx').kind).toBe('spreadsheet');
    expect(classifyFile('bundle.zip').kind).toBe('zip');
    expect(classifyFile('photo.jpg').kind).toBe('image');
    expect(classifyFile('readme.md').kind).toBe('edit');
    expect(classifyFile('script.py').kind).toBe('code-readonly');
    expect(classifyFile('blob.unknownfmt').kind).toBe('unknown');
  });

  it('formats bytes and counts words', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(countWords('  hello   baby   goat  ')).toBe(3);
    expect(countWords('   ')).toBe(0);
  });
});

describe('textTools utilities', () => {
  it('validates, formats, and minifies JSON without eval', () => {
    expect(validateJson('{"a": 1}').valid).toBe(true);
    expect(validateJson('{bad}').valid).toBe(false);
    expect(validateJson('').valid).toBe(false);

    const formatted = formatJson('{"a":1,"b":[2,3]}');
    expect(formatted.ok).toBe(true);
    expect(formatted.text).toContain('\n  "a": 1');

    const minified = minifyJson('{\n  "a": 1,\n  "b": [2, 3]\n}');
    expect(minified.ok).toBe(true);
    expect(minified.text).toBe('{"a":1,"b":[2,3]}');
  });

  it('checks SRT timestamps and flags inverted ranges', () => {
    const validSrt = `1
00:00:01,000 --> 00:00:03,500
Hello goat!

2
00:00:04,000 --> 00:00:06,200
Cozy vibes.`;
    expect(checkSrtTimestamps(validSrt)).toEqual({ cueCount: 2, issues: [] });

    const brokenSrt = `1
00:00:05,000 --> 00:00:02,000
Backwards cue.`;
    const res = checkSrtTimestamps(brokenSrt);
    expect(res.issues.length).toBe(1);
  });

  it('parses quoted CSV fields and paginates rows', () => {
    const csv = 'name,note\n"Goat, Baby","loves ""oats"""\nHay,fresh';
    expect(parseDelimitedText(csv, ',')).toEqual([
      ['name', 'note'],
      ['Goat, Baby', 'loves "oats"'],
      ['Hay', 'fresh'],
    ]);

    const rows = Array.from({ length: 250 }, (_, i) => i + 1);
    const p2 = paginateRows(rows, 2, 100);
    expect(p2.page).toBe(2);
    expect(p2.totalPages).toBe(3);
    expect(p2.startIndex).toBe(100);
    expect(p2.endIndex).toBe(200);
    expect(p2.items[0]).toBe(101);
  });
});

describe('imageTools OCR downscaler', () => {
  it('downscales wide photos proportionally to maxWidth 1600px', () => {
    expect(computeDownscaledDimensions(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(computeDownscaledDimensions(1200, 800, 1600)).toEqual({ width: 1200, height: 800 });
  });
});
