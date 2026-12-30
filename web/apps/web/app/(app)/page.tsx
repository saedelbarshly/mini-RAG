import { requireUser } from '@minirag/auth/server';
import { getStoredFiles } from '@minirag/files/server';
import { Workspace } from './workspace';

export default async function HomePage() {
  const { name } = await requireUser('/');
  return <Workspace userName={name} stored={await getStoredFiles()} />;
}
