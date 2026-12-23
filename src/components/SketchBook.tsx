import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Columns3, Maximize2, RotateCcw } from 'lucide-react';
import type { ArtworkItem } from '@/src/data/portfolio';

export interface SketchBookProps {
  items: ArtworkItem[];
  onSelect?: (item: ArtworkItem) => void;
  onOpenHallway?: () => void;
}

type PageContent =
  | { kind: 'cover' }
  | { kind: 'intro'; count: number }
  | { kind: 'art'; item: ArtworkItem; plate: number }
  | { kind: 'closing' }
  | { kind: 'back' };

interface Sheet {
  id: string;
  front: PageContent;
  back: PageContent;
}

function buildDesktopSheets(items: ArtworkItem[]): Sheet[] {
  const sheets: Sheet[] = [
    {
      id: 'cover-sheet',
      front: { kind: 'cover' },
      back: { kind: 'intro', count: items.length },
    },
  ];

  for (let i = 0; i < items.length; i += 2) {
    const frontArt = items[i];
    const backArt = items[i + 1];
    sheets.push({
      id: `spread-${i}`,
      front: { kind: 'art', item: frontArt, plate: i + 1 },
      back: backArt
        ? { kind: 'art', item: backArt, plate: i + 2 }
        : { kind: 'closing' },
    });
  }

  // Ensure an even number of interior artwork pages ends with a closing right page
  if (items.length % 2 === 0) {
    sheets.push({
      id: 'closing-sheet',
      front: { kind: 'closing' },
      back: { kind: 'back' },
    });
  }

  return sheets;
}

function buildMobilePages(items: ArtworkItem[]): PageContent[] {
  return [
    { kind: 'cover' },
    ...items.map((item, idx): PageContent => ({ kind: 'art', item, plate: idx + 1 })),
    { kind: 'closing' },
  ];
}

function PaperFace({
  content,
  side,
  onEnlarge,
}: {
  content: PageContent;
  side: 'front' | 'back';
  onEnlarge?: (item: ArtworkItem) => void;
}) {
  if (content.kind === 'cover') {
    return (
      <div className="sb-cover">
        <div className="sb-cover-spine" aria-hidden="true" />
        <div className="sb-cover-elastic" aria-hidden="true" />
        <div className="sb-cover-frame">
          <span className="sb-cover-kicker">Volume I · Original Works</span>
          <h3 className="sb-cover-title">SketchBook</h3>
          <div className="sb-cover-rule" aria-hidden="true" />
          <p className="sb-cover-sub">Graphite, wood &amp; fire</p>
          <span className="sb-cover-author">Sarvagya Mishra</span>
          <span className="sb-cover-hint">Tap to open</span>
        </div>
      </div>
    );
  }

  if (content.kind === 'back') {
    return (
      <div className="sb-cover sb-back-cover">
        <div className="sb-cover-frame">
          <span className="sb-cover-author">S. Mishra</span>
        </div>
      </div>
    );
  }

  if (content.kind === 'intro') {
    return (
      <div className={`sb-paper sb-paper-${side} sb-intro-paper`}>
        <div className="sb-paper-top">
          <span>Index</span>
          <span>{String(content.count).padStart(2, '0')} Plates</span>
        </div>
        <div className="sb-intro-body">
          <span className="sb-intro-mark" aria-hidden="true">
            *
          </span>
          <h4>From the sketchbook</h4>
          <p>
            Realistic pencil portraits and pyrography burned carefully onto wood — turn the
            pages to explore each piece up close.
          </p>
          <div className="sb-intro-tip">Scroll, swipe, or tap the edges to turn pages.</div>
        </div>
        <div className="sb-paper-bottom">
          <span>Chhattisgarh, India</span>
          <span>S.M.</span>
        </div>
      </div>
    );
  }

  if (content.kind === 'closing') {
    return (
      <div className={`sb-paper sb-paper-${side} sb-intro-paper`}>
        <div className="sb-paper-top">
          <span>Fin.</span>
          <span>End</span>
        </div>
        <div className="sb-intro-body">
          <h4>More coming soon.</h4>
          <p>
            New portraits and wood-burning experiments are added as they leave the desk. Follow
            along for works in progress.
          </p>
          <a
            className="sb-insta-link"
            href="https://instagram.com/sarvagya.artworks"
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            @sarvagya.artworks
          </a>
        </div>
        <div className="sb-paper-bottom">
          <span>SketchBook</span>
          <span>Vol. I</span>
        </div>
      </div>
    );
  }

  const { item, plate } = content;
  return (
    <div className={`sb-paper sb-paper-${side} sb-art-paper`}>
      <div className="sb-paper-top">
        <span>{item.category === 'pyro' ? 'Pyrography' : 'Pencil Sketch'}</span>
        <span>No. {String(plate).padStart(2, '0')}</span>
      </div>
      <div className="sb-photo-mount">
        <span className="sb-tape sb-tape-tl" aria-hidden="true" />
        <span className="sb-tape sb-tape-br" aria-hidden="true" />
        <img
          src={item.src}
          alt={`${item.title} by Sarvagya`}
          referrerPolicy="no-referrer"
          draggable={false}
        />
        {onEnlarge && (
          <button
            type="button"
            className="sb-zoom-btn"
            aria-label={`Enlarge ${item.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onEnlarge(item);
            }}
          >
            <Maximize2 size={14} />
          </button>
        )}
      </div>
      <div className="sb-paper-bottom">
        <span className="sb-plate-title">{item.title}</span>
        <span className="sb-plate-num">{String(plate).padStart(2, '0')}</span>
      </div>
    </div>
  );
}

export function SketchBook({ items, onSelect, onOpenHallway }: SketchBookProps) {
  const [flipped, setFlipped] = useState(0);
  const [mobileIndex, setMobileIndex] = useState(0);
  const [turningId, setTurningId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelLockRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);
  const navActionsRef = useRef<{
    turnNext: () => void;
    turnPrev: () => void;
  }>({ turnNext: () => {}, turnPrev: () => {} });

  const sheets = useMemo(() => buildDesktopSheets(items), [items]);
  const mobilePages = useMemo(() => buildMobilePages(items), [items]);
  const maxDesktopFlipped = Math.max(0, sheets.length - 1);
  const maxMobileIndex = Math.max(0, mobilePages.length - 1);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Reset cleanly when the category filter changes
  useEffect(() => {
    setFlipped((prev) => Math.min(prev, maxDesktopFlipped));
    setMobileIndex((prev) => Math.min(prev, maxMobileIndex));
  }, [maxDesktopFlipped, maxMobileIndex]);

  useEffect(() => {
    return () => {
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleNativeWheel = (e: WheelEvent) => {
      // Always stop the outer website from scrolling while the cursor is on the book
      e.preventDefault();
      e.stopPropagation();

      const dominant = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(dominant) < 12) return;

      const now = performance.now();
      if (now - wheelLockRef.current < 420) return;
      wheelLockRef.current = now;

      if (dominant > 0) {
        navActionsRef.current.turnNext();
      } else {
        navActionsRef.current.turnPrev();
      }
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [isMobile, items.length]);

  if (items.length === 0) return null;

  const markTurning = (id: string) => {
    setTurningId(id);
    if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
    turnTimerRef.current = setTimeout(() => setTurningId(null), 780);
  };

  const turnNext = () => {
    if (isMobile) {
      if (mobileIndex < maxMobileIndex) {
        markTurning(`m-${mobileIndex}`);
        setMobileIndex((v) => v + 1);
      }
      return;
    }
    if (flipped < maxDesktopFlipped) {
      markTurning(sheets[flipped].id);
      setFlipped((v) => v + 1);
    }
  };

  const turnPrev = () => {
    if (isMobile) {
      if (mobileIndex > 0) {
        markTurning(`m-${mobileIndex - 1}`);
        setMobileIndex((v) => v - 1);
      }
      return;
    }
    if (flipped > 0) {
      markTurning(sheets[flipped - 1].id);
      setFlipped((v) => v - 1);
    }
  };

  const closeBook = () => {
    if (isMobile) {
      setMobileIndex(0);
    } else {
      setFlipped(0);
    }
  };

  navActionsRef.current = { turnNext, turnPrev };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(delta) > 48) {
      if (delta < 0) turnNext();
      else turnPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      turnNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      turnPrev();
    } else if (e.key === 'Escape' && (isMobile ? mobileIndex > 0 : flipped > 0)) {
      e.preventDefault();
      closeBook();
    }
  };

  const isOpen = isMobile ? mobileIndex > 0 : flipped > 0;
  const canPrev = isMobile ? mobileIndex > 0 : flipped > 0;
  const canNext = isMobile ? mobileIndex < maxMobileIndex : flipped < maxDesktopFlipped;

  // Determine the visible label
  const statusLabel = (() => {
    if (isMobile) {
      if (mobileIndex === 0) return 'Closed';
      const p = mobilePages[mobileIndex];
      if (p.kind === 'art') return `${String(p.plate).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
      return 'End';
    }
    if (flipped === 0) return 'Closed · Tap to open';
    const left = sheets[flipped - 1]?.back;
    const right = sheets[flipped]?.front;
    const plates: string[] = [];
    if (left?.kind === 'art') plates.push(String(left.plate).padStart(2, '0'));
    if (right?.kind === 'art') plates.push(String(right.plate).padStart(2, '0'));
    if (plates.length === 0) return 'End';
    return `Plate ${plates.join('–')} of ${String(items.length).padStart(2, '0')}`;
  })();

  if (isMobile) {
    return (
      <div
        className="sb-wrap"
        tabIndex={0}
        role="region"
        aria-roledescription="book"
        aria-label="3D SketchBook"
        onKeyDown={handleKeyDown}
      >
        <div
          ref={stageRef}
          className="sb-mobile-stage"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragStartXRef.current = null;
          }}
        >
          <div className={`sb-mobile-book${mobileIndex === 0 ? ' is-closed' : ''}`}>
            {mobilePages.map((pageContent, idx) => {
              const isFlipped = idx < mobileIndex;
              const isTurning = turningId === `m-${idx}`;
              const zIndex = isTurning
                ? mobilePages.length + 6
                : isFlipped
                  ? idx + 1
                  : mobilePages.length - idx;
              return (
                <div
                  key={`mobile-${idx}`}
                  className={`sb-mobile-sheet${isFlipped ? ' is-flipped' : ''}`}
                  style={{ zIndex }}
                  onClick={() => {
                    if (idx === mobileIndex && mobileIndex < maxMobileIndex) turnNext();
                  }}
                >
                  <div className="sb-face sb-face-front">
                    <PaperFace content={pageContent} side="front" onEnlarge={onSelect} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sb-controls">
          <button
            type="button"
            className="sb-btn"
            onClick={turnPrev}
            disabled={!canPrev}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
            <span>Prev</span>
          </button>

          <span className="sb-status">{statusLabel}</span>

          {isOpen && !canNext ? (
            <button type="button" className="sb-btn" onClick={closeBook}>
              <RotateCcw size={14} />
              <span>Close</span>
            </button>
          ) : (
            <button
              type="button"
              className="sb-btn"
              onClick={turnNext}
              disabled={!canNext}
              aria-label={isOpen ? 'Next page' : 'Open sketchbook'}
            >
              <span>{isOpen ? 'Next' : 'Open'}</span>
              <ChevronRight size={16} />
            </button>
          )}

          {onOpenHallway && (
            <button
              type="button"
              className="sb-btn sb-btn-hallway"
              onClick={onOpenHallway}
              aria-label="Enter 3D Sketch Hallway"
            >
              <Columns3 size={14} aria-hidden="true" />
              <span>3D Hallway</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="sb-wrap"
      tabIndex={0}
      role="region"
      aria-roledescription="book"
      aria-label="3D SketchBook"
      onKeyDown={handleKeyDown}
    >
      <div
        ref={stageRef}
        className="sb-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartXRef.current = null;
        }}
      >
        <div className={`sb-book${isOpen ? ' is-open' : ' is-closed'}`}>
          {/* Subtle shadow under open/closed book */}
          <div className="sb-desk-shadow" aria-hidden="true" />

          {/* Stacked page-edge thickness on right side when closed or partially open */}
          <div className="sb-edge-right" aria-hidden="true" />

          {/* All 3D physical turning sheets */}
          {sheets.map((sheet, index) => {
            const isFlipped = index < flipped;
            const isTurning = turningId === sheet.id;
            const zIndex = isTurning
              ? sheets.length + 6
              : isFlipped
                ? index + 1
                : sheets.length - index;

            return (
              <div
                key={sheet.id}
                className={`sb-sheet${isFlipped ? ' is-flipped' : ''}`}
                style={{ zIndex }}
                onClick={() => {
                  if (isFlipped) {
                    if (index === flipped - 1) turnPrev();
                  } else if (index === flipped) {
                    turnNext();
                  }
                }}
              >
                <div className="sb-face sb-face-front">
                  <PaperFace content={sheet.front} side="front" onEnlarge={onSelect} />
                  <div className="sb-gutter-shadow sb-gutter-right" aria-hidden="true" />
                </div>
                <div className="sb-face sb-face-back">
                  <PaperFace content={sheet.back} side="back" onEnlarge={onSelect} />
                  <div className="sb-gutter-shadow sb-gutter-left" aria-hidden="true" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="sb-controls">
        <button
          type="button"
          className="sb-btn"
          onClick={turnPrev}
          disabled={!canPrev}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
          <span>Prev</span>
        </button>

        <span className="sb-status">
          <BookOpen size={14} aria-hidden="true" />
          <span>{statusLabel}</span>
        </span>

        {isOpen ? (
          <>
            <button
              type="button"
              className="sb-btn"
              onClick={turnNext}
              disabled={!canNext}
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              className="sb-btn sb-btn-ghost"
              onClick={closeBook}
              aria-label="Close sketchbook"
            >
              <RotateCcw size={14} />
              <span>Close</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            className="sb-btn sb-btn-primary"
            onClick={turnNext}
            aria-label="Open sketchbook"
          >
            <span>Open Book</span>
            <ChevronRight size={16} />
          </button>
        )}

        {onOpenHallway && (
          <button
            type="button"
            className="sb-btn sb-btn-hallway"
            onClick={onOpenHallway}
            aria-label="Enter 3D Sketch Hallway"
          >
            <Columns3 size={15} aria-hidden="true" />
            <span>3D Hallway</span>
          </button>
        )}
      </div>
    </div>
  );
}
