import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { TextField } from './TextField';

afterEach(cleanup);

const describedBy = (input: HTMLElement) =>
  (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent)
    .join(' ');

test('the label names the input and the hint describes it', () => {
  render(<TextField label="Password" hint="At least 8 characters" />);
  const input = screen.getByLabelText('Password');
  expect(describedBy(input)).toContain('At least 8 characters');
  expect(input.getAttribute('aria-invalid')).toBeNull();
});

test('an error replaces the hint and marks the input as invalid', () => {
  render(<TextField label="Password" hint="At least 8 characters" error="Too short" />);
  const input = screen.getByLabelText('Password');
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(describedBy(input)).toContain('Too short');
  expect(screen.queryByText('At least 8 characters')).toBeNull();
});
