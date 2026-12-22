'use client';

import { IconButton } from '../atoms/IconButton';
import { useMode } from '../theme/useMode';

export function ThemeToggle() {
  const [mode, setMode] = useMode();
  const next = mode === 'dark' ? 'light' : 'dark';

  return (
    <IconButton
      icon={next === 'light' ? 'sun' : 'moon'}
      label={next === 'light' ? 'Use light colours' : 'Use dark colours'}
      onPress={() => setMode(next)}
    />
  );
}
