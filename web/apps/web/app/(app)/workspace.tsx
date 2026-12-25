'use client';

import { useState } from 'react';
import { Conversation, QuestionBox, useQuestions } from '@minirag/ask';
import { AccountMenu, AccountRow, useSignOut } from '@minirag/auth';
import {
  AddFilesButton,
  DropArea,
  FileList,
  FilesButton,
  useFiles,
  type StoredFiles,
} from '@minirag/files';
import { Brand, InlineMessage, SplitWindow } from '@minirag/ui';

/** Loads the page from the start, so nothing of this user stays in memory. */
const leave = () => window.location.replace('/sign-in');

/** Shown until the first question. */
function Welcome({ isReady, isPreparing }: { isReady: boolean; isPreparing: boolean }) {
  const [title, text] = isReady
    ? ['Ask your files anything', 'Answers come only from the files you added.']
    : isPreparing
      ? ['Getting your files ready', 'You can ask as soon as the first one is done.']
      : ['No file is ready yet', 'The list of files says what went wrong.'];
  return (
    <div role="status" className="m-auto grid max-w-md gap-2 p-7 text-center">
      <h1 className="font-display text-[26px] leading-tight font-[650] tracking-[-0.018em] text-balance md:text-[31px]">
        {title}
      </h1>
      <p className="text-soft">{text}</p>
    </div>
  );
}

/** Puts the three features on one screen. They do not know about each other. */
export function Workspace({ userName, stored }: { userName: string; stored: StoredFiles }) {
  const { signOut, problem } = useSignOut(leave);
  const { files, problems, add, retry } = useFiles(stored, leave);
  const { exchanges, ask, retry: askAgain } = useQuestions(stored.project_id, leave);
  const [askedTooEarly, setAskedTooEarly] = useState(false);

  const ready = files.filter(({ state }) => state === 'ready');
  const isReady = ready.length > 0;

  const onAsk = (question: string) => {
    setAskedTooEarly(!isReady);
    if (isReady) ask(question);
    return isReady;
  };

  const messages = [...problems];
  if (problem) messages.unshift(problem);
  if (askedTooEarly && !isReady) messages.push('Wait until a file is ready, then ask again.');

  const list = { files, onAdd: add, onRetry: retry };
  const brand = <Brand name="mini-RAG" />;

  return (
    <SplitWindow
      sideLabel="Files and account"
      bar={
        <>
          {brand}
          <div className="ml-auto flex items-center gap-1">
            <FilesButton {...list} />
            <AccountMenu name={userName} onSignOut={signOut} />
          </div>
        </>
      }
      side={
        <>
          {brand}
          <FileList {...list} />
          <div className="mt-auto pt-3">
            <AccountRow name={userName} onSignOut={signOut} />
          </div>
        </>
      }
    >
      {messages.length > 0 && (
        <div className="grid gap-2 px-5 pt-5">
          {messages.map((message, index) => (
            <InlineMessage key={index} tone="error">
              {message}
            </InlineMessage>
          ))}
        </div>
      )}
      {files.length > 0 ? (
        <>
          {exchanges.length > 0 ? (
            <Conversation
              exchanges={exchanges}
              lookingThrough={ready.map(({ hue }) => hue)}
              onRetry={askAgain}
            />
          ) : (
            <Welcome
              isReady={isReady}
              isPreparing={files.some(({ state }) => state === 'reading')}
            />
          )}
          <QuestionBox onAsk={onAsk} addFiles={<AddFilesButton onAdd={add} />} />
        </>
      ) : (
        <DropArea onAdd={add} />
      )}
    </SplitWindow>
  );
}
