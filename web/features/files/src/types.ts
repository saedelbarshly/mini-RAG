import type { Hue } from '@minirag/ui';

export interface FileItem {
  id: string;
  name: string;
  hue: Hue;
  pages: number;
  state: 'ready' | 'reading' | 'failed';
  /** The line under the name: page count, progress, or what went wrong. */
  info: string;
}
