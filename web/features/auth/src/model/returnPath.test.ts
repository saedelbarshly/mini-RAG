import { expect, test } from 'vitest';
import { safeReturnPath } from './returnPath';

test.each(['/', '/no-files', '/?file=12&page=6', '/no-files#top'])('%s is kept', (path) => {
  expect(safeReturnPath(path)).toBe(path);
});

test.each([
  undefined,
  '',
  'no-files',
  'https://evil.example',
  '//evil.example',
  '/\\evil.example',
  '/\t/evil.example',
  '/.//evil.example',
  '/a/..//evil.example',
  'javascript:alert(1)',
  '//',
])('%j becomes the home page', (path) => {
  expect(safeReturnPath(path)).toBe('/');
});

test('an address with two return paths becomes the home page', () => {
  expect(safeReturnPath(['/no-files', '/'])).toBe('/');
});
