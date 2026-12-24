'use client';

import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { Icon, type IconName } from './Icon';

export interface IconButtonProps extends Omit<
  AriaButtonProps,
  'className' | 'style' | 'children' | 'aria-label'
> {
  icon: IconName;
  /** Read by screen readers. Says what pressing it does. */
  label: string;
}

export function IconButton({ icon, label, ...props }: IconButtonProps) {
  return (
    <AriaButton
      {...props}
      aria-label={label}
      className="grid size-10 flex-none place-items-center rounded-control text-soft transition-colors data-hovered:bg-hover data-hovered:text-ink"
    >
      <Icon name={icon} />
    </AriaButton>
  );
}
