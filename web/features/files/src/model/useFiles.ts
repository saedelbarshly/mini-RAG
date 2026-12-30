'use client';

import { useRef, useState } from 'react';
import { ApiError } from '@minirag/api-client';
import { HUES, type Hue } from '@minirag/ui';
import { indexFile, readFile, uploadFile, type StoredFile, type StoredFiles } from '../api/files';
import type { FileItem } from '../types';
import { failureOf, storedFailure, unfinished } from './failure';
import { problemWith, sizeText, withKnownType, withoutEnding } from './rules';

/** By place in the list, which stays the same because new files go to the end. */
const hueAt = (index: number): Hue => HUES[index % HUES.length] ?? 'sky';

function toItem(file: StoredFile, index: number): FileItem {
  const { id, name, size, status, error } = file;
  const item = { id, name: withoutEnding(name), hue: hueAt(index), size };
  if (status === 'ready') return { ...item, state: 'ready', info: sizeText(size) };
  if (status === 'failed') return { ...item, ...storedFailure(error) };
  return { ...item, ...unfinished };
}

/** A file chosen on this page. `fileId` is set once it has been uploaded. */
interface Job {
  file: File;
  fileId?: string;
}

/**
 * The user's files. New ones are uploaded, read and made searchable one after
 * the other. `problems` are the reasons why some of the last files were refused.
 */
export function useFiles(stored: StoredFiles, onSessionEnded: () => void) {
  const projectId = stored.project_id;
  const [files, setFiles] = useState(() => stored.files.map(toItem));
  const [problems, setProblems] = useState<string[]>([]);
  const jobs = useRef(new Map<string, Job>());
  const count = useRef(0);
  const last = useRef(Promise.resolve());

  const change = (id: string, next: (item: FileItem) => Partial<FileItem>) =>
    setFiles((all) => all.map((item) => (item.id === id ? { ...item, ...next(item) } : item)));

  async function prepare(id: string) {
    const say = (info: string) => change(id, () => ({ info }));
    const job = jobs.current.get(id);
    try {
      if (job && !job.fileId) say('Uploading');
      // A file from an earlier visit is in the list under the id that the API gave it.
      const fileId = job ? (job.fileId ??= await uploadFile(projectId, job.file)) : id;
      say('Reading the text');
      await readFile(projectId, fileId);
      say('Getting ready');
      await indexFile(projectId, fileId, (percent) => say(`Getting ready, ${percent}%`));
      change(id, ({ size }) => ({ state: 'ready', info: sizeText(size) }));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return onSessionEnded();
      change(id, () => failureOf(error));
    }
  }

  const queue = (id: string) => {
    last.current = last.current.then(() => prepare(id));
  };

  const add = (chosen: File[]) => {
    setProblems(chosen.map((file) => problemWith(file) ?? '').filter(Boolean));

    const accepted = chosen
      .filter((file) => !problemWith(file))
      .map((file) => ({ id: `new-${++count.current}`, file: withKnownType(file) }));
    setFiles((all) => [
      ...all,
      ...accepted.map(({ id, file }, index): FileItem => ({
        id,
        name: withoutEnding(file.name),
        hue: hueAt(all.length + index),
        size: file.size,
        state: 'reading',
        info: 'Waiting',
      })),
    ]);
    for (const { id, file } of accepted) {
      jobs.current.set(id, { file });
      queue(id);
    }
  };

  const retry = (id: string) => {
    change(id, () => ({ state: 'reading', info: 'Waiting', canRetry: false }));
    queue(id);
  };

  return { files, problems, add, retry };
}
