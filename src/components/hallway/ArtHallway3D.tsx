import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { ArtworkItem } from '@/src/data/portfolio';

export interface ArtHallway3DProps {
  items: ArtworkItem[];
  suspended?: boolean;
  onClose: () => void;
  onSelectArtwork: (item: ArtworkItem) => void;
}

// Ring geometry constants (metres; ring centre at origin)
const R = 18;
const RIN = 12.2;
const H = 6.2;
const PW = 1.36;
const PH = (PW * 763) / 567; // ~1.83m portrait aspect
const PY = 1.95;
const OUTER_COUNT = 36;
const INNER_COUNT = 24;
const STEP = (Math.PI * 2) / OUTER_COUNT;

interface Pose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

interface PrintSlot {
  wall: 'outer' | 'inner';
  angle: number;
  item: ArtworkItem;
  itemIndex: number;
  plateNum: number;
  plane: THREE.Mesh;
  labelCanvas: HTMLCanvasElement;
  labelTex: THREE.CanvasTexture;
}

interface GlideState {
  startTime: number;
  duration: number;
  from: Pose;
  to: Pose;
  mode: 'focus' | 'walk' | 'intro';
}

const SMALL_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';
const PORTRAIT_SMALL_QUERY = '(orientation: portrait) and (max-width: 1100px)';

const easeOutQuad = (t: number) => 1 - Math.pow(1 - t, 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

function getWalkPose(th: number, isPortraitSmall: boolean): Pose {
  return isPortraitSmall
    ? { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
    : { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
}

function getWalkOffset(isPortraitSmall: boolean): number {
  return isPortraitSmall ? 0.14 + 0.9 * STEP : 0.14;
}

function getFocusPose(
  angle: number,
  wall: 'outer' | 'inner',
  currentTh: number,
  isPortraitSmall: boolean
): Pose {
  let th = angle;
  while (th - currentTh > Math.PI) th -= Math.PI * 2;
  while (th - currentTh < -Math.PI) th += Math.PI * 2;

  if (wall === 'outer') {
    return {
      th,
      r: isPortraitSmall ? R - 5.2 : R - 4.26,
      yaw: Math.PI / 2,
      y: isPortraitSmall ? PY - 1.05 : PY - 0.52,
      pitch: 0,
    };
  }
  return {
    th,
    r: isPortraitSmall ? RIN + 5.2 : RIN + 4.26,
    yaw: -Math.PI / 2,
    y: isPortraitSmall ? PY - 1.05 : PY - 0.52,
    pitch: 0,
  };
}

function makeVerticalGradientTex(stops: [number, string][]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [pos, col] of stops) grad.addColorStop(pos, col);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFloorGradientTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const innerR = (512 * RIN) / R;
  const grad = ctx.createRadialGradient(512, 512, innerR, 512, 512, 512);
  grad.addColorStop(0, '#0E172B');
  grad.addColorStop(0.55, '#15213D');
  grad.addColorStop(1, '#0F192F');
  ctx.fillStyle = '#0E172B';
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePictureLightGlowTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Elliptical warm candle-gold glow pouring down from above frame's top edge
  ctx.save();
  ctx.translate(128, 186);
  ctx.scale(1, 1.3);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,206,130,1)');
  grad.addColorStop(0.32, 'rgba(255,206,130,0.62)');
  grad.addColorStop(0.66, 'rgba(255,206,130,0.2)');
  grad.addColorStop(1, 'rgba(255,206,130,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-200, -220, 400, 440);
  ctx.restore();

  // Vertical mask: full to 40%, 16% at 70%, 0 by 90%
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, 0, 0, h);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.4, 'rgba(0,0,0,1)');
  mask.addColorStop(0.7, 'rgba(0,0,0,0.16)');
  mask.addColorStop(0.9, 'rgba(0,0,0,0)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeShadowPlaneTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 32, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(0.25, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeCurvedGlowGeometry(width: number, height: number, wallRadius: number, sign: number) {
  const geo = new THREE.PlaneGeometry(width, height, 32, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = sign * (wallRadius - Math.sqrt(Math.max(0, wallRadius * wallRadius - x * x)));
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  return geo;
}

function drawLabelCanvas(canvas: HTMLCanvasElement, item: ArtworkItem, plateNum: number) {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#F6EEDC';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = '500 58px "Newsreader", Georgia, serif';
  ctx.fillText('Sarvagya Mishra', 30, 82);

  ctx.font = 'italic 400 54px "Newsreader", Georgia, serif';
  ctx.fillText(item.title, 30, 150);

  ctx.fillStyle = 'rgba(246, 238, 220, 0.7)';
  ctx.font = '400 30px "DM Mono", ui-monospace, monospace';
  const kind = item.category === 'pyro' ? 'PYROGRAPHY' : 'SKETCH';
  ctx.fillText(`PLATE ${String(plateNum).padStart(2, '0')} · ${kind}`, 30, 215);
}

export function ArtHallway3D({
  items,
  suspended = false,
  onClose,
  onSelectArtwork,
}: ArtHallway3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const enterLinkRef = useRef<HTMLButtonElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  const [view, setView] = useState<'gallery' | 'list'>('gallery');
  const [isFocused, setIsFocused] = useState(false);
  const [entered, setEntered] = useState(false);
  const [veilHidden, setVeilHidden] = useState(false);
  const [pillState, setPillState] = useState<{ visible: boolean; x: number; y: number }>({
    visible: false,
    x: 0,
    y: 0,
  });

  const onSelectRef = useRef(onSelectArtwork);
  const onCloseRef = useRef(onClose);
  const itemsRef = useRef(items);
  const suspendedRef = useRef(suspended);
  onSelectRef.current = onSelectArtwork;
  onCloseRef.current = onClose;
  itemsRef.current = items;
  suspendedRef.current = suspended;

  const lastFocusedItemRef = useRef<ArtworkItem | null>(items[0] ?? null);

  const apiRef = useRef<{
    stepSlot: (dir: 1 | -1) => void;
    focusNearestOuter: (itemIndex: number) => void;
    stepBack: () => void;
    setListOpen: (open: boolean) => void;
  }>({
    stepSlot: () => {},
    focusNearestOuter: () => {},
    stepBack: () => {},
    setListOpen: () => {},
  });

  // Measure condensed headline right edge so "VIEW ALL SKETCHES →" sits 26u beside it
  useEffect(() => {
    const placeLink = () => {
      const h = headlineRef.current;
      const link = enterLinkRef.current;
      if (!h || !link) return;
      if (window.matchMedia(SMALL_QUERY).matches) {
        link.style.left = '';
        return;
      }
      const parentRect = h.parentElement?.getBoundingClientRect();
      const rect = h.getBoundingClientRect();
      if (!parentRect) return;
      const u = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      link.style.left = `${rect.right - parentRect.left + 26 * u}px`;
    };
    placeLink();
    document.fonts?.ready.then(placeLink);
    window.addEventListener('resize', placeLink);
    return () => window.removeEventListener('resize', placeLink);
  }, [entered]);

  useEffect(() => {
    apiRef.current.setListOpen(view === 'list');
  }, [view]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const artworks = itemsRef.current;
    if (artworks.length === 0) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmall = () => window.matchMedia(SMALL_QUERY).matches;
    const isPortraitSmall = () => window.matchMedia(PORTRAIT_SMALL_QUERY).matches;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth,
      h: container.clientHeight || window.innerHeight,
    });
    const initSize = getSize();
    renderer.setSize(initSize.w, initSize.h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x17233f);
    scene.fog = new THREE.Fog(0x17233f, 10, 46);

    const camera = new THREE.PerspectiveCamera(
      initSize.w >= initSize.h ? 56 : 70,
      initSize.w / initSize.h,
      0.05,
      100
    );

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // Unlit corridor surfaces with procedural gradient shading (exact Wyrmhall ring specs)
    const outerWallTex = track(
      makeVerticalGradientTex([
        [0, '#101A30'],
        [0.2, '#192644'],
        [0.6, '#192644'],
        [0.86, '#16223D'],
        [1, '#0E172B'],
      ])
    );
    const innerWallTex = track(
      makeVerticalGradientTex([
        [0, '#121C33'],
        [0.3, '#1C2A4B'],
        [0.8, '#192644'],
        [1, '#101A2F'],
      ])
    );
    const floorTex = track(makeFloorGradientTex());
    const glowTex = track(makePictureLightGlowTex());
    const shadowTex = track(makeShadowPlaneTex());

    const outerWall = new THREE.Mesh(
      track(new THREE.CylinderGeometry(R, R, H, 160, 1, true)),
      track(new THREE.MeshBasicMaterial({ map: outerWallTex, side: THREE.BackSide }))
    );
    outerWall.position.y = H / 2;
    scene.add(outerWall);

    const innerPillar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true)),
      track(new THREE.MeshBasicMaterial({ map: innerWallTex, side: THREE.FrontSide }))
    );
    innerPillar.position.y = H / 2;
    scene.add(innerPillar);

    const floor = new THREE.Mesh(
      track(new THREE.CircleGeometry(R, 160)),
      track(new THREE.MeshBasicMaterial({ map: floorTex }))
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceiling = new THREE.Mesh(
      track(new THREE.CircleGeometry(R, 160)),
      track(new THREE.MeshBasicMaterial({ color: 0x131d35, side: THREE.BackSide }))
    );
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    scene.add(ceiling);

    // Subtle lights (kept per Wyrmhall spec)
    const hemi = new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55);
    const amb = new THREE.AmbientLight(0xfff6e6, 0.55);
    scene.add(hemi, amb);

    // Shared geometries & materials for framed artworks
    const glowOuterGeo = track(makeCurvedGlowGeometry(1.75 * PW, 1.6 * PH, 17.98, 1));
    const glowInnerGeo = track(makeCurvedGlowGeometry(1.75 * PW, 1.6 * PH, 12.22, -1));
    const glowMat = track(
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
        fog: true,
      })
    );

    const shadowGeo = track(new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH));
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );

    const frameGeo = track(new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06));
    const frameMat = track(new THREE.MeshBasicMaterial({ color: 0xc9a24a }));
    const printGeo = track(new THREE.PlaneGeometry(PW, PH));
    const labelGeo = track(new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640));

    // Load Sarvagya's real artwork textures once per unique piece (cover-cropped into portrait frame)
    const textureLoader = new THREE.TextureLoader();
    const loadedArtTextures: THREE.Texture[] = [];
    const artMaterials: THREE.MeshBasicMaterial[] = artworks.map((art) => {
      const mat = track(new THREE.MeshBasicMaterial({ color: 0x20283d }));
      return mat;
    });

    let loadedCount = 0;
    let started = false;
    let fontsReady = false;
    let texturesReady = false;

    const slots: PrintSlot[] = [];
    const hitPlanes: THREE.Mesh[] = [];

    const addSlot = (wall: 'outer' | 'inner', angle: number, itemIndex: number) => {
      const item = artworks[itemIndex];
      const group = new THREE.Group();
      const radius = wall === 'outer' ? 17.98 : 12.22;
      const gx = radius * Math.cos(angle);
      const gz = radius * Math.sin(angle);
      group.position.set(gx, 0, gz);

      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(gx * 2, 0, gz * 2);
      }

      // 1. Curved top-only candle-gold picture-light glow
      const glow = new THREE.Mesh(wall === 'outer' ? glowOuterGeo : glowInnerGeo, glowMat);
      glow.position.set(0, PY + 0.276 * PH, 0.005);
      group.add(glow);

      // 2. Shadow behind frame
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, PY - 0.06, 0.01);
      group.add(shadow);

      // 3. Gold-leaf frame (#C9A24A)
      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);
      group.add(frame);

      // 4. Print plane showing Sarvagya's real sketch/pyrography piece
      const plane = new THREE.Mesh(printGeo, artMaterials[itemIndex]);
      plane.position.set(0, PY, 0.077);
      const slotIndex = slots.length;
      plane.userData.slotIndex = slotIndex;
      group.add(plane);
      hitPlanes.push(plane);

      // 5. Serif wall label aligned with print left edge
      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 640;
      labelCanvas.height = 260;
      drawLabelCanvas(labelCanvas, item, itemIndex + 1);
      const labelTex = track(new THREE.CanvasTexture(labelCanvas));
      labelTex.colorSpace = THREE.SRGBColorSpace;
      labelTex.anisotropy = maxAnisotropy;
      const label = new THREE.Mesh(
        labelGeo,
        track(
          new THREE.MeshBasicMaterial({
            map: labelTex,
            transparent: true,
            depthWrite: false,
          })
        )
      );
      label.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
      group.add(label);

      scene.add(group);
      slots.push({
        wall,
        angle,
        item,
        itemIndex,
        plateNum: itemIndex + 1,
        plane,
        labelCanvas,
        labelTex,
      });
    };

    // Outer (right) wall: 36 prints
    for (let s = 0; s < OUTER_COUNT; s++) {
      addSlot('outer', s * ((Math.PI * 2) / OUTER_COUNT), s % artworks.length);
    }

    // Inner (left) wall: 24 prints
    for (let k = 0; k < INNER_COUNT; k++) {
      addSlot('inner', (k + 0.5) * ((Math.PI * 2) / INNER_COUNT), (k + 4) % artworks.length);
    }

    // Camera pose state
    let D = getWalkOffset(isPortraitSmall());
    let walkTargetTh = D;
    let pose: Pose = getWalkPose(D, isPortraitSmall());
    let focusedSlot: PrintSlot | null = null;
    let glide: GlideState | null = null;
    let listOpen = false;
    let cancelled = false;
    let frameId = 0;

    // Pre-allocated helpers outside tick
    const _dir = new THREE.Vector3();
    const _lookAt = new THREE.Vector3();
    const _raycaster = new THREE.Raycaster();
    const _mouse = new THREE.Vector2();

    const applyCamera = (p: Pose) => {
      const cx = p.r * Math.cos(p.th);
      const cz = p.r * Math.sin(p.th);
      camera.position.set(cx, p.y, cz);

      const tx = Math.sin(p.th);
      const tz = -Math.cos(p.th);
      const nx = Math.cos(p.th);
      const nz = Math.sin(p.th);

      _dir.set(
        Math.cos(p.yaw) * tx + Math.sin(p.yaw) * nx,
        0,
        Math.cos(p.yaw) * tz + Math.sin(p.yaw) * nz
      );
      _lookAt.set(cx + _dir.x, p.y + p.pitch, cz + _dir.z);
      camera.lookAt(_lookAt);
    };

    const startIntro = () => {
      if (started || cancelled) return;
      started = true;
      setVeilHidden(true);
      setEntered(true);

      const endPose = getWalkPose(D, isPortraitSmall());
      if (reducedMotion) {
        pose = { ...endPose };
        applyCamera(pose);
        requestRender();
        return;
      }
      const startPose: Pose = { ...endPose, th: endPose.th + 0.16, r: endPose.r - 0.35 };
      pose = { ...startPose };
      glide = {
        startTime: performance.now(),
        duration: 1400,
        from: startPose,
        to: endPose,
        mode: 'intro',
      };
      requestRender();
    };

    // Load artworks with aspect-ratio preserving cover crop UVs
    const frameAspect = PW / PH;
    artworks.forEach((art, idx) => {
      textureLoader.load(
        art.src,
        (tex) => {
          if (cancelled) {
            tex.dispose();
            return;
          }
          loadedArtTextures.push(tex);
          track(tex);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAnisotropy;

          const img = tex.image as HTMLImageElement;
          if (img && img.width > 0 && img.height > 0) {
            const imgAspect = img.width / img.height;
            if (imgAspect > frameAspect) {
              const rx = frameAspect / imgAspect;
              tex.repeat.set(rx, 1);
              tex.offset.set((1 - rx) / 2, 0);
            } else {
              const ry = imgAspect / frameAspect;
              tex.repeat.set(1, ry);
              tex.offset.set(0, (1 - ry) / 2);
            }
          }

          artMaterials[idx].color.setHex(0xffffff);
          artMaterials[idx].map = tex;
          artMaterials[idx].needsUpdate = true;
          loadedCount++;
          requestRender();
          if (loadedCount >= artworks.length) {
            texturesReady = true;
            if (fontsReady) startIntro();
          }
        },
        undefined,
        () => {
          loadedCount++;
          if (loadedCount >= artworks.length) {
            texturesReady = true;
            if (fontsReady) startIntro();
          }
        }
      );
    });

    // Redraw labels once Newsreader + DM Mono fonts finish loading
    document.fonts?.ready.then(() => {
      if (cancelled) return;
      slots.forEach((slot) => {
        drawLabelCanvas(slot.labelCanvas, slot.item, slot.plateNum);
        slot.labelTex.needsUpdate = true;
      });
      fontsReady = true;
      requestRender();
      if (texturesReady) startIntro();
    });

    // Failsafe entrance after 4s regardless
    const failsafeTimer = window.setTimeout(() => {
      startIntro();
    }, 4000);

    // On-demand render loop with software WebGL pacing
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (cancelled) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (cancelled) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let needsMore = false;

        if (glide) {
          const rawT = glide.duration === 0 ? 1 : Math.min((now - glide.startTime) / glide.duration, 1);
          if (glide.mode === 'intro') {
            const e = easeOutExpo(rawT);
            pose.th = glide.from.th + (glide.to.th - glide.from.th) * e;
            pose.r = glide.from.r + (glide.to.r - glide.from.r) * e;
            pose.yaw = glide.from.yaw + (glide.to.yaw - glide.from.yaw) * e;
            pose.y = glide.from.y + (glide.to.y - glide.from.y) * e;
            pose.pitch = glide.from.pitch + (glide.to.pitch - glide.from.pitch) * e;
          } else {
            const eTh = easeOutQuart(rawT);
            const eYaw = easeOutQuad(rawT);
            const eOther = easeOutCubic(rawT);
            pose.th = glide.from.th + (glide.to.th - glide.from.th) * eTh;
            pose.yaw = glide.from.yaw + (glide.to.yaw - glide.from.yaw) * eYaw;
            pose.r = glide.from.r + (glide.to.r - glide.from.r) * eOther;
            pose.y = glide.from.y + (glide.to.y - glide.from.y) * eOther;
            pose.pitch = glide.from.pitch + (glide.to.pitch - glide.from.pitch) * eOther;
          }
          if (rawT >= 1) {
            pose = { ...glide.to };
            if (glide.mode === 'walk' || glide.mode === 'intro') {
              walkTargetTh = pose.th;
            }
            glide = null;
          } else {
            needsMore = true;
          }
        } else if (!focusedSlot) {
          // Smooth exponential follow (0.36s time constant → ~0.8s glide tail)
          const diff = walkTargetTh - pose.th;
          if (Math.abs(diff) > 0.00015) {
            const k = reducedMotion ? 1 : 1 - Math.exp(-dt / 0.36);
            pose.th += diff * k;
            needsMore = true;
          } else {
            pose.th = walkTargetTh;
          }
        }

        applyCamera(pose);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const startFocus = (slot: PrintSlot) => {
      focusedSlot = slot;
      lastFocusedItemRef.current = slot.item;
      setIsFocused(true);
      const to = getFocusPose(slot.angle, slot.wall, pose.th, isPortraitSmall());
      glide = {
        startTime: performance.now(),
        duration: reducedMotion ? 0 : 950,
        from: { ...pose },
        to,
        mode: 'focus',
      };
      if (isSmall()) {
        setPillState({ visible: true, x: window.innerWidth / 2, y: window.innerHeight * 0.55 });
      }
      requestRender();
    };

    const stepBack = () => {
      if (!focusedSlot) return;
      focusedSlot = null;
      setIsFocused(false);
      setPillState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      const targetTh = pose.th + D;
      walkTargetTh = targetTh;
      const to = getWalkPose(targetTh, isPortraitSmall());
      glide = {
        startTime: performance.now(),
        duration: reducedMotion ? 0 : 950,
        from: { ...pose },
        to,
        mode: 'walk',
      };
      requestRender();
    };

    const stepSlot = (dir: 1 | -1) => {
      if (focusedSlot) {
        stepBack();
        return;
      }
      walkTargetTh = (Math.round((walkTargetTh - D) / STEP) - dir) * STEP + D;
      requestRender();
    };

    const focusNearestOuter = (itemIndex: number) => {
      let best: PrintSlot | null = null;
      let bestDiff = Infinity;
      for (const s of slots) {
        if (s.wall !== 'outer' || s.itemIndex !== itemIndex) continue;
        let diff = Math.abs(s.angle - pose.th);
        while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = s;
        }
      }
      if (best) startFocus(best);
    };

    apiRef.current = {
      stepSlot,
      focusNearestOuter,
      stepBack,
      setListOpen: (open: boolean) => {
        listOpen = open;
      },
    };

    // Initial frame behind the navy veil
    applyCamera({ ...pose, th: pose.th + 0.16, r: pose.r - 0.35 });
    requestRender();

    // Pointer / wheel / keyboard interactions
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let startTh = 0;
    let hoverSlot: PrintSlot | null = null;

    const raycastPrint = (clientX: number, clientY: number): PrintSlot | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouse, camera);
      const hits = _raycaster.intersectObjects(hitPlanes, false);
      if (hits.length === 0) return null;
      const idx = hits[0].object.userData.slotIndex as number;
      return slots[idx] ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (listOpen || suspendedRef.current) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      startTh = walkTargetTh;
      renderer.domElement.style.cursor = 'grabbing';
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (listOpen || suspendedRef.current) return;
      if (dragging) {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 6) {
          moved = true;
          if (focusedSlot) {
            stepBack();
            startTh = walkTargetTh;
          }
        }
        if (moved) {
          const factor = isSmall() ? 0.0042 : 0.0022;
          const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          walkTargetTh = startTh + delta * factor;
          requestRender();
        }
        return;
      }

      const slot = raycastPrint(e.clientX, e.clientY);
      hoverSlot = slot;
      renderer.domElement.style.cursor = slot ? 'pointer' : 'grab';

      if (focusedSlot && slot === focusedSlot && !isSmall()) {
        setPillState({ visible: true, x: e.clientX, y: e.clientY });
      } else if (!isSmall()) {
        setPillState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (listOpen || suspendedRef.current) return;
      dragging = false;
      renderer.domElement.style.cursor = hoverSlot ? 'pointer' : 'grab';
      if (moved) return;

      const slot = raycastPrint(e.clientX, e.clientY);
      if (slot) {
        if (focusedSlot === slot) {
          onSelectRef.current(slot.item);
        } else {
          startFocus(slot);
        }
      } else if (focusedSlot) {
        stepBack();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (listOpen || suspendedRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      if (focusedSlot) {
        stepBack();
      }
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      walkTargetTh += -dy * 0.0016;
      requestRender();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (suspendedRef.current) return;
      if (e.key === 'Escape') {
        if (listOpen) {
          setView('gallery');
          return;
        }
        if (focusedSlot) {
          stepBack();
        } else {
          onCloseRef.current();
        }
        return;
      }
      if (listOpen) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepSlot(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepSlot(-1);
      }
    };

    const onResize = () => {
      const sz = getSize();
      camera.aspect = sz.w / sz.h;
      camera.fov = sz.w >= sz.h ? 56 : 70;
      camera.updateProjectionMatrix();
      renderer.setSize(sz.w, sz.h);
      D = getWalkOffset(isPortraitSmall());
      requestRender();
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      window.clearTimeout(failsafeTimer);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.body.style.overflow = prevOverflow;
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const openList = () => setView('list');
  const openGallery = () => {
    setView('gallery');
    const last = lastFocusedItemRef.current;
    if (last) {
      const idx = items.findIndex((x) => x.id === last.id);
      if (idx >= 0) apiRef.current.focusNearestOuter(idx);
    }
  };

  return (
    <div
      className={`wyrm-root${entered ? ' is-entered' : ''}${view === 'list' ? ' is-list' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="3D Sketch Hallway"
    >
      {/* Top Nav */}
      <header className={`wyrm-nav${view === 'list' ? ' solid' : ''}`}>
        <button type="button" className="wyrm-logo" onClick={openGallery}>
          S. Mishra
        </button>
        <nav className="wyrm-nav-links" aria-label="Hallway navigation">
          <button
            type="button"
            className={view === 'gallery' ? 'act' : undefined}
            onClick={openGallery}
          >
            Hallway
          </button>
          <button
            type="button"
            className={view === 'list' ? 'act' : undefined}
            onClick={openList}
          >
            All Sketches
          </button>
        </nav>
        <div className="wyrm-nav-right">
          <button type="button" className="wyrm-exit" onClick={onClose}>
            <X size={15} aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* WebGL Curved Ring Corridor */}
      <main className="wyrm-gallery">
        <div ref={mountRef} className="wyrm-canvas-mount" />
        <div className={`wyrm-veil${veilHidden ? ' gone' : ''}`} aria-hidden="true" />
      </main>

      {/* Wyrmhall Gallery UI */}
      <div className={`wyrm-gui${view === 'list' ? ' hidden-gui' : ''}`}>
        <div className="wyrm-arrows">
          <button
            type="button"
            className="wyrm-circle-btn"
            aria-label="Previous sketch"
            onClick={() => apiRef.current.stepSlot(-1)}
          >
            <ArrowLeft size={20} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            className="wyrm-circle-btn"
            aria-label="Next sketch"
            onClick={() => apiRef.current.stepSlot(1)}
          >
            <ArrowRight size={20} strokeWidth={1.6} />
          </button>
        </div>

        <div className="wyrm-hint">
          <span className="wyrm-mask">
            <span className="wyrm-rise" style={{ '--d': '0' } as React.CSSProperties}>
              {isFocused ? 'Click the sketch to open it' : 'Scroll or drag to walk round'}
            </span>
          </span>
          <span className="wyrm-mask">
            <span className="wyrm-rise" style={{ '--d': '1' } as React.CSSProperties}>
              {isFocused ? 'Esc or click away to step back' : 'Click a sketch to look closer'}
            </span>
          </span>
        </div>

        <div className="wyrm-toggle" role="group" aria-label="Hallway view mode">
          <button
            type="button"
            className={view === 'gallery' ? 'act' : undefined}
            onClick={openGallery}
          >
            GALLERY
          </button>
          <button
            type="button"
            className={view === 'list' ? 'act' : undefined}
            onClick={openList}
          >
            LIST
          </button>
        </div>

        <div className="wyrm-caption">
          <span className="wyrm-mask wyrm-kicker">
            <span className="wyrm-rise" style={{ '--d': '2' } as React.CSSProperties}>
              YOU ARE WALKING PAST
            </span>
          </span>
          <div className="wyrm-headline-row">
            <span className="wyrm-mask">
              <h1
                ref={headlineRef}
                className="wyrm-headline wyrm-rise"
                style={{ '--d': '3' } as React.CSSProperties}
              >
                SKETCH HALL
              </h1>
            </span>
            <button
              ref={enterLinkRef}
              type="button"
              className="wyrm-enter-link"
              onClick={openList}
            >
              <span className="wyrm-mask">
                <span className="wyrm-rise" style={{ '--d': '4' } as React.CSSProperties}>
                  ENTER THE COLLECTION →
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Floating Cursor Pill when hovering focused sketch */}
      <div
        ref={pillRef}
        className={`wyrm-pill${pillState.visible && view === 'gallery' ? ' on' : ''}`}
        style={{ left: `${pillState.x}px`, top: `${pillState.y}px` }}
        aria-hidden="true"
      >
        OPEN THE SKETCH
      </div>

      {/* Midnight-Navy List View */}
      <section className={`wyrm-list${view === 'list' ? ' on' : ''}`} aria-hidden={view !== 'list'}>
        <h2>SKETCH HALL — ALL WORKS</h2>
        <div className="wyrm-grid">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className="wyrm-card"
              onClick={() => {
                lastFocusedItemRef.current = item;
                onSelectArtwork(item);
              }}
            >
              <div className="wyrm-card-mat">
                <img src={item.src} alt={`${item.title} by Sarvagya`} referrerPolicy="no-referrer" />
              </div>
              <span className="wyrm-card-title">{item.title}</span>
              <span className="wyrm-card-artist">Sarvagya Mishra</span>
              <span className="wyrm-card-meta">
                PLATE {String(idx + 1).padStart(2, '0')} ·{' '}
                {item.category === 'pyro' ? 'PYROGRAPHY' : 'SKETCH'}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
