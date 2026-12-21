import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface FocusBlurLink {
  label: string;
  href?: string;
  accent: string;
  subtitle?: string;
}

const DEFAULT_LINKS: FocusBlurLink[] = [
  {
    label: '@Instagram',
    href: 'https://instagram.com/sarvagya.artworks',
    accent: '#e63946',
    subtitle: 'sarvagya.artworks',
  },
  {
    label: '@Threads',
    accent: '#ff8c1a',
  },
  {
    label: '@Twitter',
    accent: '#2563eb',
  },
  {
    label: '@GitHub',
    accent: '#1faa59',
  },
];

interface FocusBlurProps {
  items?: FocusBlurLink[];
}

export function FocusBlur({ items = DEFAULT_LINKS }: FocusBlurProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const handleLinkClick = (item: FocusBlurLink) => {
    if (!item.href) {
      setNotice(`${item.label} link hasn't been added yet — share your URL anytime to connect it.`);
      return;
    }
    setNotice(null);
  };

  return (
    <div className="w-full flex flex-col items-center gap-4">
      <div
        className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 py-6 px-4 sm:px-10"
        onMouseLeave={() => setActiveIndex(null)}
      >
        {items.map((item, index) => {
          const isActive = activeIndex === index;
          const isAnyActive = activeIndex !== null;
          const isInactive = isAnyActive && !isActive;

          const commonClassName =
            'focus-blur-item relative font-semibold text-lg sm:text-2xl no-underline select-none outline-none px-3 py-2 cursor-pointer whitespace-nowrap bg-transparent border-0';

          const dynamicStyle = {
            filter: isInactive && !prefersReducedMotion ? 'blur(4px)' : 'none',
            opacity: isInactive ? 0.35 : 1,
            color: isActive ? item.accent : 'var(--fg)',
          };

          const inner = (
            <>
              <span className="relative z-10">{item.label}</span>
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.28 }}
                    animate={{ opacity: 1, scale: 1.08 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.28 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.1 }
                        : { type: 'spring', stiffness: 350, damping: 28 }
                    }
                    className="focus-blur-frame absolute inset-0 border-2 border-dashed rounded-lg pointer-events-none z-0"
                    style={{
                      borderColor: item.accent,
                      margin: '-4px -8px',
                    }}
                  />
                )}
              </AnimatePresence>
            </>
          );

          if (item.href) {
            return (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                onClick={() => handleLinkClick(item)}
                className={commonClassName}
                style={dynamicStyle}
                title={item.subtitle ? `${item.label} · ${item.subtitle}` : item.label}
              >
                {inner}
              </a>
            );
          }

          return (
            <button
              key={item.label}
              type="button"
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex(null)}
              onClick={() => handleLinkClick(item)}
              className={commonClassName}
              style={dynamicStyle}
            >
              {inner}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {notice && (
          <motion.p
            key={notice}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="text-sm text-[var(--mute)] m-0"
            role="status"
          >
            {notice}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
