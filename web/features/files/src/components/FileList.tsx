'use client';

import { Button } from 'react-aria-components';
import { cx, PageThumb } from '@minirag/ui';
import type { FileItem } from '../types';
import { AddFilesButton, type AddFiles } from './FilePicker';

export interface FileListProps extends AddFiles {
  files: FileItem[];
  /** For a failed file with `canRetry`. */
  onRetry: (id: string) => void;
}

function Row({ file }: { file: FileItem }) {
  return (
    <>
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
    </>
  );
}

const row =
  'flex w-full items-center gap-3 rounded-row p-2 text-left @max-[9rem]:justify-center transition-colors';

/** Shows only the page pictures when its container is a narrow rail. */
export function FileList({ files, onAdd, onRetry }: FileListProps) {
  return (
    <section aria-label="Files" className="flex min-h-0 flex-col">
      <div className="mt-[26px] mb-1.5 flex items-center justify-between @max-[9rem]:justify-center">
        <h2 className="text-sm font-semibold text-soft @max-[9rem]:sr-only">Files</h2>
        <AddFilesButton onAdd={onAdd} />
      </div>
      <ul className="-ml-2 grid gap-0.5 overflow-y-auto p-0.5 @max-[9rem]:ml-0">
        {files.map((file) => (
          <li key={file.id} className="relative">
            {file.canRetry ? (
              <Button
                onPress={() => onRetry(file.id)}
                className={cx(row, 'data-hovered:bg-hover')}
              >
                <Row file={file} />
              </Button>
            ) : (
              <div className={row}>
                <Row file={file} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
