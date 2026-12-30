import { requestFromServer } from '@minirag/api-client/server';
import type { StoredFiles } from './api/files';

/** The files of the user who opened the page. */
export const getStoredFiles = () => requestFromServer<StoredFiles>('/data/files');
