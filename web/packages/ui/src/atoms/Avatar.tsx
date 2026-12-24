import { cx } from '../cx';
import { hueClass, type Hue } from '../hues';

/** The first letters of the first and last word. Whole characters, so emoji and accents survive. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words.at(-1)] : [words[0]];
  return letters
    .map((word) => [...(word ?? '')][0] ?? '')
    .join('')
    .toLocaleUpperCase();
}

/** Decorative. Show or announce the full name next to it. */
export function Avatar({ name, hue = 'lilac' }: { name: string; hue?: Hue }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        hueClass[hue],
        'grid size-9 flex-none place-items-center rounded-full bg-tint text-[13px] font-[650] text-deep',
      )}
    >
      {initials(name)}
    </span>
  );
}
