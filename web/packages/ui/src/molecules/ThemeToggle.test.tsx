import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { parseMode } from '../theme/mode';
import { ThemeToggle } from './ThemeToggle';

let systemIsDark = false;
let systemChanged = () => {};

beforeEach(() => {
  systemIsDark = false;
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return systemIsDark;
    },
    addEventListener: (_: string, listener: () => void) => (systemChanged = listener),
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.mode;
  document.cookie = 'mode=; max-age=0; path=/';
});

test('follows the system until the user chooses', () => {
  render(<ThemeToggle />);
  screen.getByRole('button', { name: 'Use dark colours' });

  systemIsDark = true;
  act(() => systemChanged());
  screen.getByRole('button', { name: 'Use light colours' });
});

test('a choice is applied, remembered, and wins over the system', () => {
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole('button', { name: 'Use dark colours' }));

  expect(document.documentElement.dataset.mode).toBe('dark');
  expect(document.cookie).toContain('mode=dark');
  screen.getByRole('button', { name: 'Use light colours' });
});

test('ignores a cookie value it does not know', () => {
  expect(parseMode('dark')).toBe('dark');
  expect(parseMode('"><script>')).toBeUndefined();
  expect(parseMode(undefined)).toBeUndefined();
});
