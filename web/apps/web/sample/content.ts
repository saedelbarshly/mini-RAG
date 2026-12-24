/** Made-up content, so the design can be seen before anything real is connected. */
import type { Claim, Exchange } from '@minirag/ask';
import type { FileItem } from '@minirag/files';

export const person = 'Mona Adel';

export const files: FileItem[] = [
  { id: 'lease', name: 'Apartment lease', hue: 'sky', pages: 14, state: 'ready', info: '14 pages' },
  {
    id: 'manual',
    name: 'Boiler manual',
    hue: 'peach',
    pages: 38,
    state: 'ready',
    info: '38 pages',
  },
  { id: 'rules', name: 'Building rules', hue: 'mint', pages: 4, state: 'ready', info: '4 pages' },
  {
    id: 'meeting',
    name: 'Owners meeting',
    hue: 'lilac',
    pages: 22,
    state: 'reading',
    info: 'Reading page 9 of 22',
  },
  {
    id: 'scan',
    name: 'Scan 0041',
    hue: 'sky',
    pages: 1,
    state: 'failed',
    info: 'No text found. Try a version with selectable text',
  },
];

/** Where each file opens when it is chosen from the list. */
export const firstPage: Record<string, number> = { lease: 6, manual: 31, rules: 2 };

function claim(
  fileId: string,
  short: string,
  page: number,
  passageId: string,
  text: string,
): Claim {
  const file = files.find(({ id }) => id === fileId)!;
  return {
    id: passageId,
    text,
    label: `${short}, page ${page}`,
    source: { fileId, fileName: file.name, hue: file.hue, page, passageId },
  };
}

export const conversation: Exchange[] = [
  {
    id: 'boiler',
    question: 'Who pays if the boiler breaks down?',
    answer: [
      claim(
        'lease',
        'Lease',
        6,
        'repairs',
        'Your landlord pays for the repair, as long as you report the fault in writing within 48 hours.',
      ),
      claim(
        'lease',
        'Lease',
        7,
        'neglect',
        'You pay if it broke because the yearly service was missed.',
      ),
    ],
  },
  {
    id: 'service',
    question: 'What does the yearly service include?',
    answer: [
      claim(
        'manual',
        'Manual',
        31,
        'service',
        'A technician checks the pressure, cleans the burner and tests the relief valve.',
      ),
    ],
  },
];

/** Every new question gets this answer for now. */
export const nextQuestion = 'Can I paint the walls?';
export const nextAnswer: Claim[] = [
  claim(
    'rules',
    'Rules',
    2,
    'paint',
    'Yes, any colour you like, but you need to paint them white again before you move out.',
  ),
  claim('rules', 'Rules', 2, 'door', 'Leave the outside of your front door as it is.'),
];
