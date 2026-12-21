import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { TechProject } from '@/src/data/portfolio';

interface PhoneShowcaseProps {
  projects: TechProject[];
  onEnlarge?: (src: string, caption: string) => void;
}

const DEFAULT_ROT = { rx: 5, ry: -16 };
const ACCENTS = ['#ff8c1a', '#e63946', '#1faa59', '#2563eb'];

export function PhoneShowcase({ projects, onEnlarge }: PhoneShowcaseProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [rotation, setRotation] = useState(DEFAULT_ROT);
  const [isDragging, setIsDragging] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const dragRef = useRef<{ active: boolean; lx: number; ly: number }>({
    active: false,
    lx: 0,
    ly: 0,
  });
  const videoRef = useRef<HTMLVideoElement>(null);

  const current = projects[selectedIndex] ?? projects[0];
  const accent = ACCENTS[selectedIndex % ACCENTS.length];

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, current?.videoSrc]);

  if (!current) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { active: true, lx: e.clientX, ly: e.clientY };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on unsupported devices
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lx;
    const dy = e.clientY - dragRef.current.ly;
    dragRef.current.lx = e.clientX;
    dragRef.current.ly = e.clientY;
    setRotation((prev) => ({
      rx: Math.max(-35, Math.min(35, prev.rx - dy * 0.35)),
      ry: Math.max(-55, Math.min(55, prev.ry + dx * 0.45)),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
  };

  return (
    <div className="phone-showcase" style={{ '--phone-acc': accent } as React.CSSProperties}>
      <div className="phone-info">
        <span className="phone-kicker">Interactive 3D Preview</span>
        <div className="phone-tabs" role="tablist" aria-label="Choose app preview">
          {projects.map((proj, idx) => (
            <button
              key={proj.id}
              type="button"
              role="tab"
              aria-selected={idx === selectedIndex}
              className={`phone-tab${idx === selectedIndex ? ' act' : ''}`}
              onClick={() => {
                setSelectedIndex(idx);
                setIsPlaying(true);
              }}
            >
              {proj.title}
            </button>
          ))}
        </div>

        <span className="badge">{current.badge}</span>
        <h3>{current.title}</h3>
        <p>{current.description}</p>

        <div className="phone-info-actions">
          {current.url && (
            <a
              className="phone-ctrl-btn phone-ctrl-primary"
              href={current.url}
              target="_blank"
              rel="noreferrer"
            >
              <span>Visit {current.title}</span>
              <ExternalLink size={14} />
            </a>
          )}
          {current.videoSrc ? (
            <>
              <button
                type="button"
                className="phone-ctrl-btn"
                onClick={() => setIsPlaying((p) => !p)}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                className="phone-ctrl-btn"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute video' : 'Mute video'}
              >
                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{isMuted ? 'Muted' : 'Sound'}</span>
              </button>
            </>
          ) : (
            onEnlarge &&
            current.image && (
              <button
                type="button"
                className="phone-ctrl-btn"
                onClick={() => onEnlarge(current.image, current.imageAlt)}
              >
                <Maximize2 size={14} />
                <span>View Screenshot</span>
              </button>
            )
          )}
          <button
            type="button"
            className="phone-ctrl-btn phone-ctrl-ghost"
            onClick={() => setRotation(DEFAULT_ROT)}
            aria-label="Reset 3D phone angle"
          >
            <RotateCcw size={14} />
            <span>Reset Angle</span>
          </button>
        </div>

        <p className="phone-hint">Drag the phone to rotate it in 3D.</p>
      </div>

      <div
        className={`phone-stage${isDragging ? ' dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className="phone-3d"
          style={{
            transform: `rotateX(${rotation.rx}deg) rotateY(${rotation.ry}deg)`,
          }}
        >
          {/* Back shell */}
          <div className="phone-back" aria-hidden="true">
            <div className="phone-cam-bump">
              <span className="phone-lens" />
              <span className="phone-lens" />
            </div>
          </div>

          {/* Metallic frame thickness */}
          <div className="phone-side phone-side-left" aria-hidden="true" />
          <div className="phone-side phone-side-right" aria-hidden="true">
            <span className="phone-hw-btn" />
          </div>
          <div className="phone-side phone-side-top" aria-hidden="true" />
          <div className="phone-side phone-side-bottom" aria-hidden="true" />

          {/* Front screen face */}
          <div className="phone-front">
            <div className="phone-screen">
              <div className="phone-island" aria-hidden="true" />

              {current.videoSrc ? (
                <video
                  key={current.videoSrc}
                  ref={videoRef}
                  className="phone-media"
                  src={current.videoSrc}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  poster={current.image || undefined}
                />
              ) : (
                <img
                  className="phone-media"
                  src={current.image}
                  alt={current.imageAlt}
                  referrerPolicy="no-referrer"
                  draggable={false}
                />
              )}

              <div className="phone-sheen" aria-hidden="true" />
              <div className="phone-home-bar" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="phone-floor-shadow" aria-hidden="true" />
      </div>
    </div>
  );
}
