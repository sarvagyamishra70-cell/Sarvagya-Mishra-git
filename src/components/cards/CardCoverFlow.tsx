import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ArtworkItem } from '@/src/data/portfolio';

export interface CardCoverFlowProps {
  items: ArtworkItem[];
  hovered?: boolean;
  onSelect?: (item: ArtworkItem) => void;
}

const RUBIK_ACCENTS = ['#e63946', '#ff8c1a', '#ffd60a', '#1faa59', '#2563eb'];

export function CardCoverFlow({ items, hovered = false, onSelect }: CardCoverFlowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(hovered);
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef(0);
  const dragStartX = useRef<number | null>(null);
  const navActionsRef = useRef<{ goPrev: () => void; goNext: () => void }>({
    goPrev: () => {},
    goNext: () => {},
  });

  useEffect(() => {
    setIsHovered(hovered);
  }, [hovered]);

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(Math.max(0, items.length - 1));
    }
  }, [items.length, activeIndex]);

  const total = items.length;
  const goPrev = () => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };
  const goNext = () => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev + 1) % total);
  };

  navActionsRef.current = { goPrev, goNext };

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleNativeWheel = (e: WheelEvent) => {
      // Lock outer page scroll while hovering Cover Flow
      e.preventDefault();
      e.stopPropagation();

      const dominant = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(dominant) < 10) return;

      const now = performance.now();
      if (now - wheelLockRef.current < 260) return;
      wheelLockRef.current = now;

      if (dominant > 0) {
        navActionsRef.current.goNext();
      } else {
        navActionsRef.current.goPrev();
      }
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [total]);

  if (total === 0) {
    return null;
  }

  const expanded = hovered || isHovered;
  const activeItem = items[Math.min(activeIndex, total - 1)];

  const getOffset = (index: number) => {
    let diff = index - activeIndex;
    if (total > 2) {
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
    }
    return diff;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(activeItem);
    }
  };

  return (
    <div
      className="coverflow-wrap"
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Artwork cover flow"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(hovered)}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={stageRef}
        className="coverflow-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartX.current = null;
        }}
      >
        {items.map((item, index) => {
          const offset = getOffset(index);
          const absOffset = Math.abs(offset);
          const isCenter = offset === 0;
          const isVisible = absOffset <= 3;

          if (!isVisible) return null;

          const baseSpread = expanded ? 175 : 138;
          const extraSpread = expanded ? 115 : 88;
          const x =
            offset === 0
              ? 0
              : Math.sign(offset) * (baseSpread + (absOffset - 1) * extraSpread);
          const z = isCenter ? 60 : -80 - (absOffset - 1) * 70;
          const rotateY = isCenter ? 0 : Math.sign(offset) * (expanded ? -38 : -44);
          const scale = isCenter ? (expanded ? 1.04 : 1) : Math.max(0.68, 0.88 - absOffset * 0.08);
          const opacity = isCenter ? 1 : Math.max(0.25, 0.82 - absOffset * 0.22);
          const accent = RUBIK_ACCENTS[index % RUBIK_ACCENTS.length];

          return (
            <motion.button
              key={item.id}
              type="button"
              className="coverflow-card"
              onClick={() => {
                if (isCenter) {
                  onSelect?.(item);
                } else {
                  setActiveIndex(index);
                }
              }}
              aria-label={isCenter ? `Open ${item.title} in lightbox` : `View ${item.title}`}
              aria-current={isCenter ? 'true' : undefined}
              initial={false}
              animate={{
                x,
                z,
                rotateY: prefersReducedMotion ? 0 : rotateY,
                scale,
                opacity,
              }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.15 }
                  : { type: 'spring', stiffness: 260, damping: 28, mass: 0.85 }
              }
              style={{
                zIndex: 20 - absOffset,
                borderColor: isCenter ? accent : 'var(--line)',
                boxShadow: isCenter
                  ? `0 26px 60px rgba(0, 0, 0, 0.6), 0 0 0 1px ${accent}55`
                  : '0 16px 36px rgba(0, 0, 0, 0.45)',
              }}
            >
              <img
                src={item.src}
                alt={`${item.title} by Sarvagya`}
                referrerPolicy="no-referrer"
                draggable={false}
              />
              <span className="coverflow-caption">
                <span>{item.title}</span>
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="coverflow-controls">
        <button
          type="button"
          className="coverflow-nav-btn"
          onClick={goPrev}
          aria-label="Previous artwork"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="coverflow-meta">
          <span className="coverflow-title">{activeItem.title}</span>
          <span className="coverflow-sep" aria-hidden="true">
            ·
          </span>
          <span className="coverflow-count">
            {String(Math.min(activeIndex + 1, total)).padStart(2, '0')} /{' '}
            {String(total).padStart(2, '0')}
          </span>
        </div>

        <button
          type="button"
          className="coverflow-nav-btn"
          onClick={goNext}
          aria-label="Next artwork"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
