'use client';

import type { ReactNode } from 'react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cx } from '../cx';

export interface ButtonProps extends Omit<AriaButtonProps, 'className' | 'style' | 'children'> {
  children: ReactNode;
  /** Fills the width of its container. */
  wide?: boolean;
  /** Looks like a link, for a small action beside the main one. */
  quiet?: boolean;
}

const loud =
  'inline-flex min-h-[46px] items-center justify-center gap-2 rounded-control bg-accent px-5 font-semibold text-on-accent transition-colors ' +
  'data-hovered:bg-accent-hover data-pressed:bg-accent-hover data-disabled:opacity-55 data-pending:opacity-70';
const soft =
  'rounded py-1 font-semibold text-accent underline-offset-4 data-hovered:underline aria-disabled:text-soft aria-disabled:no-underline';

/** While isPending is set the button stays focusable but ignores presses. */
export function Button({ wide, quiet, ...props }: ButtonProps) {
  return <AriaButton {...props} className={cx(quiet ? soft : loud, wide && 'w-full')} />;
}
