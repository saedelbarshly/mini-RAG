import { Workspace } from '../workspace';

/** The screen a new user sees. It has its own address only while the design is reviewed. */
export default function NoFilesPage() {
  return <Workspace files={[]} conversation={[]} />;
}
