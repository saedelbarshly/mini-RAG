/** Runs the same standalone server the container runs, instead of `next start`. */
import { cpSync } from 'node:fs';

cpSync('.next/static', '.next/standalone/apps/web/.next/static', { recursive: true });
await import('../.next/standalone/apps/web/server.js');
