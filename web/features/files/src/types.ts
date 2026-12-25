import type { Hue } from '@minirag/ui';

export interface FileItem {
  id: string;
  name: string;
  hue: Hue;
  /** In bytes. */
  size: number;
  state: 'ready' | 'reading' | 'failed';
  /** The line under the name: size, progress, or what went wrong. */
  info: string;
  /** For a failed file that may work the next time. */
  canRetry?: boolean;
}
