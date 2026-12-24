import { expect, test } from 'vitest';
import { initials } from './Avatar';

test.each([
  ['Mona Adel', 'MA'],
  ['Mona', 'M'],
  ['  Ana María de la Cruz ', 'AC'],
  ['منى عادل', 'مع'],
  ['😀 Smith', '😀S'],
  ['', ''],
])('initials of %j are %j', (name, expected) => {
  expect(initials(name)).toBe(expected);
});
