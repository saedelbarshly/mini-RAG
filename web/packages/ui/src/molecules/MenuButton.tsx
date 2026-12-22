'use client';

import type { ReactNode } from 'react';
import { Button, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { Icon, type IconName } from '../atoms/Icon';

export interface MenuAction {
  id: string;
  label: string;
  icon: IconName;
  onSelect: () => void;
}

export interface MenuButtonProps {
  /** Read by screen readers. Says what the menu is for. */
  label: string;
  actions: MenuAction[];
  children: ReactNode;
}

export function MenuButton({ label, actions, children }: MenuButtonProps) {
  return (
    <MenuTrigger>
      <Button aria-label={label} className="grid size-11 place-items-center rounded-full">
        {children}
      </Button>
      <Popover
        placement="bottom end"
        className="min-w-52 rounded-row border border-line bg-raised p-1.5 text-ink shadow-lift"
      >
        <Menu
          aria-label={label}
          className="outline-0"
          onAction={(id) => actions.find((action) => action.id === id)?.onSelect()}
        >
          {actions.map((action) => (
            <MenuItem
              key={action.id}
              id={action.id}
              textValue={action.label}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 outline-0 data-focused:bg-hover"
            >
              <Icon name={action.icon} />
              {action.label}
            </MenuItem>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
