import type { Hue } from '@minirag/ui';

/** Where a sentence came from. The hue is the colour of its file. */
export interface Source {
  fileId: string;
  fileName: string;
  hue: Hue;
  page: number;
  passageId: string;
}

export interface Citation {
  /** Short enough to read inside a sentence, such as "Lease, page 6". */
  label: string;
  source: Source;
}

export interface Claim {
  id: string;
  text: string;
  /** Always missing for now: the API does not say yet where an answer came from. */
  citation?: Citation;
}

export interface Exchange {
  id: string;
  question: string;
  /** Missing while the answer is being looked up. */
  answer?: Claim[];
  /** Why there is no answer. */
  problem?: string;
}
