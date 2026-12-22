import type { Hue } from '@minirag/ui';

/** Where a sentence came from. The hue is the colour of its file. */
export interface Source {
  fileId: string;
  fileName: string;
  hue: Hue;
  page: number;
  passageId: string;
}

export interface Claim {
  id: string;
  text: string;
  /** Short enough to read inside a sentence, such as "Lease, page 6". */
  label: string;
  source: Source;
}

export interface Exchange {
  id: string;
  question: string;
  /** Missing while the answer is being looked up. */
  answer?: Claim[];
}
