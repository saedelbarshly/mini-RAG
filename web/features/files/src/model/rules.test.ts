import { expect, test } from 'vitest';
import { problemWith, sizeText, withKnownType, withoutEnding } from './rules';

const MB = 1024 * 1024;

/** A file that says it has this size, without using the memory. */
function fileOf(name: string, size = 10, type = '') {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

test.each(['lease.pdf', 'LEASE.PDF', 'notes.txt', 'عقد الشقة 2026.txt', 'v1.2.pdf'])(
  '%s can be added',
  (name) => {
    expect(problemWith(fileOf(name))).toBeUndefined();
    expect(problemWith(fileOf(name, 50 * MB))).toBeUndefined();
  },
);

test.each(['photo.png', 'report.docx', 'lease.pdf.exe', 'pdf', 'x.constructor', ''])(
  '%j is the wrong type',
  (name) => {
    expect(problemWith(fileOf(name))).toContain('only PDF and plain text files work');
  },
);

test('an empty or a very large file is refused, by name', () => {
  expect(problemWith(fileOf('a.txt', 0))).toBe('a.txt is empty');
  expect(problemWith(fileOf('a.pdf', 50 * MB + 1))).toBe('a.pdf is larger than 50 MB');
});

test('the type follows the ending, whatever the computer says', () => {
  expect(withKnownType(fileOf('a.TXT')).type).toBe('text/plain');
  expect(withKnownType(fileOf('a.pdf', 10, 'application/x-other')).type).toBe('application/pdf');
});

test('the list shows the name without its ending', () => {
  expect(withoutEnding('egypt.txt')).toBe('egypt');
  expect(withoutEnding('v1.2.pdf')).toBe('v1.2');
  expect(withoutEnding('no ending')).toBe('no ending');
  expect(withoutEnding('.txt')).toBe('.txt');
});

test.each([
  [1, '1 KB'],
  [79_835, '78 KB'],
  [1000 * 1024, '1.0 MB'],
  [30 * MB, '30.0 MB'],
])('%i bytes is %s', (bytes, text) => {
  expect(sizeText(bytes)).toBe(text);
});
