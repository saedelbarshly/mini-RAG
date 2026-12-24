'use client';

import type { ReactNode } from 'react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cx } from '../cx';

export interface ButtonProps extends Omit<AriaButtonProps, 'className' | 'style' | 'children'> {
  children: ReactNode;
  /** Fills the width of its container. */
  wide?: boolean;
}

/** While isPending is set the button stays focusable but ignores presses. */
export function Button({ wide, ...props }: ButtonProps) {
  return (
    <AriaButton
      {...props}
      className={cx(
        'inline-flex min-h-[46px] items-center justify-center gap-2 rounded-control bg-accent px-5 font-semibold text-on-accent transition-colors',
        'data-hovered:bg-accent-hover data-pressed:bg-accent-hover data-disabled:opacity-55 data-pending:opacity-70',
        wide && 'w-full',
      )}
    />
  );
}
