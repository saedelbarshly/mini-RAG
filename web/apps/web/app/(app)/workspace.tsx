'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Conversation, QuestionBox, type Exchange } from '@minirag/ask';
import { AccountMenu, AccountRow } from '@minirag/auth';
import { DropArea, FileList, FilesButton, PageViewer, type FileItem } from '@minirag/files';
import { Brand, SplitWindow } from '@minirag/ui';
import { firstPage, nextAnswer, nextQuestion, person } from '@/sample/content';
import { SamplePage } from '@/sample/pages';

interface OpenPage {
  fileId: string;
  page: number;
  passageId?: string;
  /** The sentence that led here. */
  claimId?: string;
}

/** Puts the three features on one screen. They do not know about each other. */
export function Workspace(props: {
  files: FileItem[];
  conversation: Exchange[];
  start?: OpenPage;
}) {
  const { files, conversation, start } = props;
  const router = useRouter();
  const [exchanges, setExchanges] = useState(conversation);
  const [open, setOpen] = useState(start);
  const [isOpen, setIsOpen] = useState<boolean | 'beside'>(start ? 'beside' : false);
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = (page: OpenPage) => {
    setOpen(page);
    setIsOpen(true);
  };

  useEffect(() => () => clearTimeout(waiting.current), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const ask = (text: string) => {
    const id = crypto.randomUUID();
    setExchanges((all) => [...all, { id, question: text || nextQuestion }]);
    waiting.current = setTimeout(() => {
      const answer = nextAnswer.map((claim) => ({ ...claim, id: `${id}-${claim.id}` }));
      setExchanges((all) => all.map((item) => (item.id === id ? { ...item, answer } : item)));
      const [first] = answer;
      if (first) {
        setOpen({ ...first.source, claimId: first.id });
        setIsOpen('beside');
      }
    }, 2000);
  };

  const file = files.find(({ id }) => id === open?.fileId);

  const signOut = () => router.push('/sign-in');
  const list = {
    files,
    openId: isOpen ? open?.fileId : undefined,
    onOpen: (id: string) => show({ fileId: id, page: firstPage[id] ?? 1 }),
    onAdd: () => router.push('/no-files'),
  };
  const brand = <Brand name="mini-RAG" />;

  return (
    <SplitWindow
      sideLabel="Files and account"
      bar={
        <>
          {brand}
          <div className="ml-auto flex items-center gap-1">
            <FilesButton {...list} />
            <AccountMenu name={person} onSignOut={signOut} />
          </div>
        </>
      }
      side={
        <>
          {brand}
          <FileList {...list} />
          <div className="mt-auto pt-3">
            <AccountRow name={person} onSignOut={signOut} />
          </div>
        </>
      }
      isPanelOpen={isOpen}
      panel={
        file &&
        open && (
          <PageViewer
            file={file}
            page={open.page}
            onPage={(page) => show({ fileId: open.fileId, page })}
            onClose={() => setIsOpen(false)}
          >
            <SamplePage fileId={open.fileId} page={open.page} citedId={open.passageId} />
          </PageViewer>
        )
      }
    >
      {files.length > 0 ? (
        <>
          <Conversation
            exchanges={exchanges}
            activeClaimId={isOpen ? open?.claimId : undefined}
            lookingThrough={files.filter(({ state }) => state === 'ready').map(({ hue }) => hue)}
            onOpen={({ id, source }) => show({ ...source, claimId: id })}
          />
          <QuestionBox onAsk={ask} onAddFiles={list.onAdd} />
        </>
      ) : (
        <DropArea onChoose={() => router.push('/')} />
      )}
    </SplitWindow>
  );
}
