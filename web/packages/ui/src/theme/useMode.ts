'use client';

import { useSyncExternalStore } from 'react';
import { MODE_COOKIE, parseMode, type Mode } from './mode';

const YEAR = 60 * 60 * 24 * 365;
const listeners = new Set<() => void>();
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');

function subscribe(listener: () => void) {
  listeners.add(listener);
  systemDark().addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    systemDark().removeEventListener('change', listener);
  };
}

function current(): Mode {
  return (
    parseMode(document.documentElement.dataset.mode) ?? (systemDark().matches ? 'dark' : 'light')
  );
}

function choose(mode: Mode) {
  document.documentElement.dataset.mode = mode;
  document.cookie = `${MODE_COOKIE}=${mode}; path=/; max-age=${YEAR}; samesite=lax`;
  listeners.forEach((listener) => listener());
}

/** The mode in use, or undefined on the server, where the system's choice is unknown. */
export function useMode(): [Mode | undefined, (mode: Mode) => void] {
  return [useSyncExternalStore(subscribe, current, () => undefined), choose];
}
