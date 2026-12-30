'use client';

import type { ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { cx, hueClass, Icon, type IconName } from '@minirag/ui';
import type { FileItem } from '../types';

function HeadButton(props: { icon: IconName; label: string; onPress: () => void; off?: boolean }) {
  return (
    <Button
      aria-label={props.label}
      isDisabled={props.off}
      onPress={props.onPress}
      className="grid size-10 flex-none place-items-center rounded-control transition-colors data-disabled:opacity-40 data-hovered:bg-mid"
    >
      <Icon name={props.icon} />
    </Button>
  );
}

export interface PageViewerProps {
  file: FileItem;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  onClose: () => void;
  children: ReactNode;
}

/**
 * The panel takes the colour of the file lying on it. Not used yet: the API has
 * to serve the original file first, and say which page an answer came from.
 */
export function PageViewer({ file, page, pages, onPage, onClose, children }: PageViewerProps) {
  return (
    <section
      aria-label={`${file.name}, page ${page}`}
      className={cx(
        hueClass[file.hue],
        'flex h-full flex-col bg-tint text-deep transition-colors duration-350',
      )}
    >
      <header className="flex items-center gap-1.5 py-3.5 pr-3.5 pl-[26px] whitespace-nowrap">
        <h2 className="min-w-0 flex-1 truncate font-[650]">
          <bdi>{file.name}</bdi>
        </h2>
        <HeadButton
          icon="previous"
          label="Previous page"
          off={page <= 1}
          onPress={() => onPage(page - 1)}
        />
        <span className="text-sm tabular-nums">
          {page} of {pages}
        </span>
        <HeadButton
          icon="next"
          label="Next page"
          off={page >= pages}
          onPress={() => onPage(page + 1)}
        />
        <HeadButton icon="close" label="Close page" onPress={onClose} />
      </header>
      <div className="min-h-0 flex-1 overflow-auto px-3.5 pt-2.5 pb-9 md:px-7">
        {/* The key lays the page down again whenever it changes. */}
        <article
          key={`${file.id}-${page}`}
          className="relative mx-auto min-h-[690px] w-full max-w-[540px] animate-lay rounded bg-sheet px-[26px] pt-8 pb-11 font-page text-sm leading-[1.62] text-sheet-ink shadow-sheet md:px-12 md:pt-[46px]"
        >
          {/* Paper stays paper in dark mode, so its highlights keep their light colours. */}
          <div className="scheme-light">{children}</div>
          <span className="absolute inset-x-0 bottom-5 text-center text-xs text-[#5f6779]">
            {page}
          </span>
        </article>
      </div>
    </section>
  );
}
