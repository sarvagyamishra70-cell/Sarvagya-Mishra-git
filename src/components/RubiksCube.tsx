import { useEffect, useRef } from 'react';

interface Cubie {
  el: HTMLDivElement;
  m: DOMMatrix;
}

const SIZE = 64;
const HALF = 32;
const COLORS: Record<string, string> = {
  f: '#1faa59',
  b: '#2563eb',
  r: '#e63946',
  l: '#ff8c1a',
  t: '#f5f5f5',
  d: '#ffd60a',
};
const AXES: [number, number, number][] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

export function RubiksCube() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const cube = cubeRef.current;
    if (!scene || !cube) return;

    cube.innerHTML = '';
    const cubies: Cubie[] = [];
    const still = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const el = document.createElement('div');
          el.className = 'cubie';
          const faces: [string, boolean, string][] = [
            ['f', z === 1, `translateZ(${HALF}px)`],
            ['b', z === -1, `rotateY(180deg) translateZ(${HALF}px)`],
            ['r', x === 1, `rotateY(90deg) translateZ(${HALF}px)`],
            ['l', x === -1, `rotateY(-90deg) translateZ(${HALF}px)`],
            ['t', y === -1, `rotateX(90deg) translateZ(${HALF}px)`],
            ['d', y === 1, `rotateX(-90deg) translateZ(${HALF}px)`],
          ];
          faces.forEach(([key, outer, transform]) => {
            const face = document.createElement('div');
            face.className = 'face';
            face.style.background = outer ? COLORS[key] : '#0b0b0f';
            face.style.transform = transform;
            el.appendChild(face);
          });
          const m = new DOMMatrix().translate(x * SIZE, y * SIZE, z * SIZE);
          el.style.transform = m.toString();
          cube.appendChild(el);
          cubies.push({ el, m });
        }
      }
    }

    let rx = -24;
    let ry = -32;
    let drag = false;
    let lx = 0;
    let ly = 0;
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let spinRafId: number | null = null;
    let turnRafId: number | null = null;

    const view = () => {
      cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    };
    view();

    const onPointerDown = (e: PointerEvent) => {
      drag = true;
      lx = e.clientX;
      ly = e.clientY;
      try {
        scene.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on unsupported devices
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!drag) return;
      ry += (e.clientX - lx) * 0.6;
      rx = Math.max(-80, Math.min(80, rx - (e.clientY - ly) * 0.6));
      lx = e.clientX;
      ly = e.clientY;
      view();
    };

    const onPointerUp = () => {
      drag = false;
    };

    scene.addEventListener('pointerdown', onPointerDown);
    scene.addEventListener('pointermove', onPointerMove);
    scene.addEventListener('pointerup', onPointerUp);
    scene.addEventListener('pointercancel', onPointerUp);

    const turn = (a: number, l: number, dir: number, done: () => void) => {
      const slice = cubies.filter(
        (c) => Math.round([c.m.m41, c.m.m42, c.m.m43][a] / SIZE) === l
      );
      const t0 = performance.now();
      const dur = 520;
      const ax = AXES[a];
      const rot = (deg: number) =>
        new DOMMatrix().rotateAxisAngleSelf(ax[0], ax[1], ax[2], deg);

      const step = (t: number) => {
        if (cancelled) return;
        const p = Math.min((t - t0) / dur, 1);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const R = rot(dir * 90 * eased);
        slice.forEach((c) => {
          c.el.style.transform = R.multiply(c.m).toString();
        });
        if (p < 1) {
          turnRafId = requestAnimationFrame(step);
        } else {
          slice.forEach((c) => {
            const n = R.multiply(c.m);
            n.m41 = Math.round(n.m41 / SIZE) * SIZE;
            n.m42 = Math.round(n.m42 / SIZE) * SIZE;
            n.m43 = Math.round(n.m43 / SIZE) * SIZE;
            c.m = n;
            c.el.style.transform = n.toString();
          });
          done();
        }
      };

      turnRafId = requestAnimationFrame(step);
    };

    const moves: [number, number, number][] = [];
    let phase: 'scramble' | 'pause1' | 'solve' | 'pause2' = 'scramble';

    const next = () => {
      if (cancelled) return;
      const delay = 260;
      if (phase === 'scramble') {
        const mv: [number, number, number] = [
          Math.floor(Math.random() * 3),
          Math.floor(Math.random() * 3) - 1,
          Math.random() < 0.5 ? 1 : -1,
        ];
        moves.push(mv);
        if (moves.length >= 7) phase = 'pause1';
        turn(mv[0], mv[1], mv[2], () => {
          timeoutId = setTimeout(next, delay);
        });
      } else if (phase === 'pause1') {
        phase = 'solve';
        timeoutId = setTimeout(next, 900);
      } else if (phase === 'solve') {
        const mv = moves.pop();
        if (!mv) {
          phase = 'pause2';
          timeoutId = setTimeout(next, delay);
          return;
        }
        turn(mv[0], mv[1], -mv[2], () => {
          if (!moves.length) phase = 'pause2';
          timeoutId = setTimeout(next, delay);
        });
      } else {
        phase = 'scramble';
        timeoutId = setTimeout(next, 2200);
      }
    };

    let isVisible = true;
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    visibilityObserver.observe(scene);

    if (!still) {
      timeoutId = setTimeout(next, 1200);
      const spin = () => {
        if (cancelled) return;
        if (!drag && isVisible) {
          ry += 0.22;
          view();
        }
        spinRafId = requestAnimationFrame(spin);
      };
      spinRafId = requestAnimationFrame(spin);
    }

    return () => {
      cancelled = true;
      visibilityObserver.disconnect();
      if (timeoutId) clearTimeout(timeoutId);
      if (spinRafId) cancelAnimationFrame(spinRafId);
      if (turnRafId) cancelAnimationFrame(turnRafId);
      scene.removeEventListener('pointerdown', onPointerDown);
      scene.removeEventListener('pointermove', onPointerMove);
      scene.removeEventListener('pointerup', onPointerUp);
      scene.removeEventListener('pointercancel', onPointerUp);
      cube.innerHTML = '';
    };
  }, []);

  return (
    <div className="cubebox">
      <div className="scene" ref={sceneRef}>
        <div className="cube3d" ref={cubeRef} />
      </div>
      <p className="cap">I like to solve puzzles</p>
      <small>Drag the cube to spin it</small>
    </div>
  );
}
