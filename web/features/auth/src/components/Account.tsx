'use client';

import { Avatar, IconButton, initials, MenuButton, ThemeToggle, useMode } from '@minirag/ui';

export interface AccountProps {
  name: string;
  onSignOut: () => void;
}

/** For the bottom of the side list. Stacks when the list is a narrow rail. */
export function AccountRow({ name, onSignOut }: AccountProps) {
  return (
    <div className="flex items-center gap-1 @max-[9rem]:flex-col">
      <Avatar name={name} />
      <span className="ml-1.5 min-w-0 flex-1 truncate text-sm font-semibold @max-[9rem]:sr-only">
        {name}
      </span>
      <ThemeToggle />
      <IconButton icon="sign-out" label="Sign out" onPress={onSignOut} />
    </div>
  );
}

/** For the header on phones. */
export function AccountMenu({ name, onSignOut }: AccountProps) {
  const [mode, setMode] = useMode();
  const isDark = mode === 'dark';

  return (
    <MenuButton
      label={`${initials(name)}, account of ${name}`}
      actions={[
        {
          id: 'mode',
          label: isDark ? 'Use light colours' : 'Use dark colours',
          icon: isDark ? 'sun' : 'moon',
          onSelect: () => setMode(isDark ? 'light' : 'dark'),
        },
        { id: 'sign-out', label: 'Sign out', icon: 'sign-out', onSelect: onSignOut },
      ]}
    >
      <Avatar name={name} />
    </MenuButton>
  );
}
