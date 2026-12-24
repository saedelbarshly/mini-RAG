import { conversation, files } from '@/sample/content';
import { Workspace } from './workspace';

const start = { fileId: 'lease', page: 6, passageId: 'repairs', claimId: 'repairs' };

export default function HomePage() {
  return <Workspace files={files} conversation={conversation} start={start} />;
}
