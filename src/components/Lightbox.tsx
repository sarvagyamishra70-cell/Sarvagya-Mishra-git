import { useEffect } from 'react';

interface LightboxProps {
  src: string | null;
  caption: string;
  onClose: () => void;
}

export function Lightbox({ src, caption, onClose }: LightboxProps) {
  useEffect(() => {
    if (!src) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [src, onClose]);

  return (
    <div
      className={`lightbox${src ? ' on' : ''}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-hidden={!src}
      aria-label={caption || 'Enlarged image preview'}
    >
      {src && <img src={src} alt={caption} referrerPolicy="no-referrer" />}
      <span>{caption}</span>
    </div>
  );
}
