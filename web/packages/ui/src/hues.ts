export const HUES = ['sky', 'peach', 'mint', 'lilac'] as const;

export type Hue = (typeof HUES)[number];

/** Written out in full so Tailwind can find the class names. */
export const hueClass: Record<Hue, string> = {
  sky: 'hue-sky',
  peach: 'hue-peach',
  mint: 'hue-mint',
  lilac: 'hue-lilac',
};
