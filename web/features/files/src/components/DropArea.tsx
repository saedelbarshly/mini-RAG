'use client';

import { DropZone, isFileDropItem } from 'react-aria-components';
import { Button, cx, hueClass, type Hue } from '@minirag/ui';
import { RULES } from '../model/rules';
import { FilePicker, type AddFiles } from './FilePicker';

const pages: [Hue, string][] = [
  [
    'peach',
    '-translate-x-[62px] -rotate-11 group-hover:-translate-x-[104px] group-hover:-rotate-16 group-data-drop-target:-translate-x-[104px] group-data-drop-target:-rotate-16',
  ],
  [
    'mint',
    'translate-x-[62px] rotate-11 group-hover:translate-x-[104px] group-hover:rotate-16 group-data-drop-target:translate-x-[104px] group-data-drop-target:rotate-16',
  ],
  ['sky', '-translate-y-2 group-hover:-translate-y-4 group-data-drop-target:-translate-y-4'],
];

/** Shown before the first file. The pages spread out when a file is near. */
export function DropArea({ onAdd }: AddFiles) {
  return (
    <div className="grid flex-1 place-items-center p-7">
      <DropZone
        aria-label="Drop files here"
        onDrop={async ({ items }) =>
          onAdd(await Promise.all(items.filter(isFileDropItem).map((item) => item.getFile())))
        }
        className="hue-lilac group w-full max-w-[620px] rounded-[28px] border-2 border-dashed border-line px-7 pt-12 pb-11 text-center transition-colors duration-250 hover:border-mid hover:bg-canvas data-drop-target:border-mid data-drop-target:bg-canvas"
      >
        <div aria-hidden="true" className="relative mb-[30px] h-[168px]">
          {pages.map(([hue, position]) => (
            <span
              key={hue}
              className={cx(
                hueClass[hue],
                'absolute top-3.5 left-1/2 -ml-[54px] h-[138px] w-[108px] rounded-[10px] bg-tint shadow-lift',
                'transition-[translate,rotate] duration-450 ease-[cubic-bezier(0.2,0.9,0.3,1.2)]',
                position,
              )}
            >
              <span className="absolute inset-x-[18px] top-5 h-[11px] rounded bg-mid" />
              <span className="absolute inset-x-[18px] top-11 bottom-5 bg-[repeating-linear-gradient(var(--color-mid)_0_4px,transparent_4px_13px)] opacity-55" />
            </span>
          ))}
        </div>
        <h1 className="font-display text-[26px] leading-tight font-[650] tracking-[-0.018em] md:text-[31px]">
          Drop in your first file
        </h1>
        <p className="mt-2 mb-6 text-soft">{RULES}</p>
        <FilePicker onAdd={onAdd}>
          <Button>Choose files</Button>
        </FilePicker>
      </DropZone>
    </div>
  );
}
