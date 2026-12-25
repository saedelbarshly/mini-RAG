'use client';

import type { ReactNode } from 'react';
import { FileTrigger } from 'react-aria-components';
import { IconButton } from '@minirag/ui';
import { ACCEPTED } from '../model/rules';

export interface AddFiles {
  onAdd: (files: File[]) => void;
}

/** Makes the button inside it open the computer's own window for choosing files. */
export function FilePicker({ onAdd, children }: AddFiles & { children: ReactNode }) {
  return (
    <FileTrigger
      allowsMultiple
      acceptedFileTypes={ACCEPTED}
      onSelect={(chosen) => {
        if (chosen) onAdd([...chosen]);
      }}
    >
      {children}
    </FileTrigger>
  );
}

export function AddFilesButton({ onAdd }: AddFiles) {
  return (
    <FilePicker onAdd={onAdd}>
      <IconButton icon="plus" label="Add files" />
    </FilePicker>
  );
}
