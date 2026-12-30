import { request } from '@minirag/api-client';

/** One file, as in src/routes/schemes/data.py. */
export interface StoredFile {
  id: string;
  name: string;
  size: number;
  /** `read` means split into passages, but not searchable yet. */
  status: 'uploaded' | 'read' | 'ready' | 'failed';
  /** Why it failed, as a code. */
  error: string | null;
}

/** The user's project and its files. */
export interface StoredFiles {
  project_id: number;
  files: StoredFile[];
}

/** Returns the id of the file, for the two steps after it. */
export async function uploadFile(projectId: number, file: File): Promise<string> {
  const upload = new FormData();
  upload.append('file', file);
  const { file_id } = await request<{ file_id: string }>(`/data/upload/${projectId}`, {
    method: 'POST',
    upload,
  });
  return file_id;
}

/** Splits the text into passages. Doing it again changes nothing. */
export async function readFile(projectId: number, fileId: string): Promise<void> {
  await request(`/data/process/${projectId}`, { method: 'POST', json: { file_id: fileId } });
}

interface IndexStep {
  inserted_item_count: number;
  total_item_count: number;
  next_page: number | null;
}

/** Makes the passages searchable, in as many requests as the file needs. */
export async function indexFile(
  projectId: number,
  fileId: string,
  onProgress: (percent: number) => void,
): Promise<void> {
  let page: number | null = 1;
  let done = 0;
  while (page !== null) {
    const step: IndexStep = await request<IndexStep>(`/nlp/index/push/${projectId}`, {
      method: 'POST',
      json: { file_id: fileId, page },
    });
    done += step.inserted_item_count;
    onProgress(Math.floor((100 * done) / step.total_item_count));
    page = step.next_page;
  }
}
