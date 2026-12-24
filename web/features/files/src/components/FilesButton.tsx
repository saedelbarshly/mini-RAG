'use client';

import { Button, Dialog, DialogTrigger, Modal, ModalOverlay } from 'react-aria-components';
import { PageThumb } from '@minirag/ui';
import { FileList, type FileListProps } from './FileList';

/** The file list on phones, opened from the header. */
export function FilesButton(props: FileListProps) {
  return (
    <DialogTrigger>
      <Button className="flex min-h-11 items-center rounded-control px-3 font-semibold data-hovered:bg-hover">
        <span className="mr-3 flex -space-x-3">
          {props.files.slice(0, 3).map((file) => (
            <span
              key={file.id}
              className="-mx-1 scale-[0.62] rounded shadow-[0_0_0_3px_var(--color-canvas)]"
            >
              <PageThumb hue={file.hue} />
            </span>
          ))}
        </span>
        {props.files.length > 0 ? 'Files' : 'Add files'}
      </Button>
      <ModalOverlay
        isDismissable
        className="fixed inset-0 z-20 flex items-end bg-[rgb(20_26_44/0.45)]"
      >
        <Modal className="max-h-[80dvh] w-full overflow-y-auto rounded-t-3xl bg-canvas px-5 pb-8 text-ink shadow-lift">
          <Dialog aria-label="Files" className="outline-0">
            {({ close }) => (
              <FileList
                {...props}
                onOpen={(id) => {
                  close();
                  props.onOpen(id);
                }}
              />
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
