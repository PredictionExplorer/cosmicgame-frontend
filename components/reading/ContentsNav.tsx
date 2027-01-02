'use client';

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ListTree } from 'lucide-react';

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

import { findEntry, flattenContents, type ContentsCopy, type ContentsEntry } from './contents';
import { ContentsList, ContentsRail } from './ContentsRail';
import { prefersReducedMotion } from './scrolling';
import { observeStudy, type StudyResource } from './study';
import { useReadingPosition, type ReadingPosition } from './useReadingPosition';

interface SheetProps {
  entries: readonly ContentsEntry[];
  copy: ContentsCopy;
  position: ReadingPosition;
}

/**
 * Below `lg`: a floating Contents button, shown once the in-flow contents has
 * scrolled away, naming the section being read and underlined by the reading
 * progress. It opens the full contents in a bottom sheet; choosing an entry
 * closes the sheet and moves there, focus included.
 */
function ContentsSheet({ entries, copy, position }: SheetProps) {
  const { activeId, progress, pastAnchor } = position;
  const [open, setOpen] = useState(false);
  const target = useRef<string | null>(null);

  const current = findEntry(entries, activeId);
  const visible = pastAnchor || open;

  const navigate = (id: string, event: MouseEvent<HTMLAnchorElement>) => {
    // The sheet locks page scroll while it is open: move once it has closed.
    event.preventDefault();
    target.current = id;
    setOpen(false);
  };

  return (
    <div
      data-action-dock
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] transition-[opacity,transform] duration-base lg:hidden',
        visible ? 'opacity-100' : 'translate-y-3 opacity-0',
      )}
    >
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            tabIndex={visible ? undefined : -1}
            aria-hidden={visible ? undefined : true}
            data-testid="contents-sheet-trigger"
            className={cn(
              // One fixed width, the section's name truncating inside it: the pill
              // never resizes as the reader moves from section to section.
              'glass relative inline-flex min-h-11 w-[min(22rem,100%)] items-center gap-2.5 overflow-hidden rounded-pill border border-rule py-2 pl-4 pr-5 shadow-float type-label text-foreground',
              visible && 'pointer-events-auto',
            )}
          >
            <ListTree aria-hidden className="size-4 shrink-0 text-primary" />
            <span className="shrink-0">{copy.openLabel}</span>
            {current ? (
              <span className="min-w-0 truncate text-muted-foreground">
                {current.number ? (
                  <span className="tabular-nums">{`${current.number} `}</span>
                ) : null}
                {current.label}
              </span>
            ) : null}
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary"
              style={{ transform: `scaleX(${progress})` }}
            />
          </button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            const id = target.current;
            if (!id) return;
            target.current = null;
            event.preventDefault();
            const element = document.getElementById(id);
            if (!element) return;
            element.scrollIntoView({
              block: 'start',
              behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            });
            window.history.replaceState(null, '', `#${id}`);
            const heading = element.querySelector<HTMLElement>('h2, h3');
            (heading ?? element).focus({ preventScroll: true });
          }}
          className="flex max-h-[85dvh] flex-col gap-0 rounded-t-surface border-t border-rule bg-background p-0"
        >
          <div className="border-b border-rule-faint px-5 pb-3 pt-5 pr-16">
            <SheetTitle className="type-eyebrow text-subtle">{copy.railLabel}</SheetTitle>
          </div>
          <nav
            aria-label={copy.railLabel}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
          >
            <div className="relative ml-1">
              <span aria-hidden className="absolute inset-y-0 left-0 w-px bg-rule" />
              <ContentsList
                entries={entries}
                activeId={activeId}
                expand="all"
                onNavigate={navigate}
              />
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export interface ReadingContentsProps {
  resource?: StudyResource;
  entries: readonly ContentsEntry[];
  copy: ContentsCopy;
  /** The id of the article whose position and progress the contents follow. */
  articleId: string;
  /** Where "Back to top" goes: usually the H1's id. */
  topId: string;
  /** The in-flow contents list below `lg`; the floating button waits until it has scrolled away. */
  anchorId: string;
  /** Extra actions at the foot of the rail, e.g. the PDF download. */
  railFooter?: ReactNode;
}

/**
 * Wayfinding for a long read, with one scroll-spy: the sticky rail from `lg`
 * (place this in the grid's rail column) and, below `lg`, the floating
 * Contents button with its bottom sheet.
 */
export function ReadingContents({
  resource,
  entries,
  copy,
  articleId,
  topId,
  anchorId,
  railFooter,
}: ReadingContentsProps) {
  const position = useReadingPosition(flattenContents(entries), articleId, anchorId);
  useEffect(() => {
    const article = document.getElementById(articleId);
    if (article && resource) return observeStudy(article, resource);
    return undefined;
  }, [articleId, resource]);
  return (
    <>
      <ContentsRail
        entries={entries}
        copy={copy}
        position={position}
        topId={topId}
        footer={railFooter}
      />
      <ContentsSheet entries={entries} copy={copy} position={position} />
    </>
  );
}
