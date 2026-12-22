'use client';

import { Button } from 'react-aria-components';
import { cx, IconButton, PageThumb } from '@minirag/ui';
import type { FileItem } from '../types';

export interface FileListProps {
  files: FileItem[];
  openId?: string;
  onOpen: (id: string) => void;
  onAdd: () => void;
}

/** Shows only the page pictures when its container is a narrow rail. */
export function FileList({ files, openId, onOpen, onAdd }: FileListProps) {
  return (
    <section aria-label="Files" className="flex min-h-0 flex-col">
      <div className="mt-[26px] mb-1.5 flex items-center justify-between @max-[9rem]:justify-center">
        <h2 className="text-sm font-semibold text-soft @max-[9rem]:sr-only">Files</h2>
        <IconButton icon="plus" label="Add files" onPress={onAdd} />
      </div>
      <ul className="-ml-2 grid gap-0.5 overflow-y-auto p-0.5 @max-[9rem]:ml-0">
        {files.map((file) => {
          const isOpen = file.id === openId;
          return (
            <li key={file.id} className="relative">
              <Button
                isDisabled={file.state !== 'ready'}
                aria-current={isOpen || undefined}
                onPress={() => onOpen(file.id)}
                className={cx(
                  'flex w-full items-center gap-3 rounded-row p-2 text-left @max-[9rem]:justify-center transition-colors data-hovered:bg-hover',
                  isOpen && 'bg-panel data-hovered:bg-panel',
                )}
              >
                <PageThumb hue={file.hue} state={file.state} />
                <span className="min-w-0 @max-[9rem]:sr-only">
                  <span className="block leading-[1.3] font-semibold wrap-anywhere">
                    <bdi>{file.name}</bdi>
                  </span>
                  <span
                    className={cx(
                      'mt-px block text-[13px] leading-[1.35]',
                      file.state === 'failed' ? 'text-bad' : 'text-soft',
                    )}
                  >
                    {file.info}
                  </span>
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
