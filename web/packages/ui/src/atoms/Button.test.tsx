import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Button } from './Button';

afterEach(cleanup);

test('a quiet button looks like a link and is still a button', () => {
  render(<Button quiet>Send again</Button>);
  const { className } = screen.getByRole('button', { name: 'Send again' });
  expect(className).toContain('text-accent');
  expect(className).not.toContain('bg-accent');
});
