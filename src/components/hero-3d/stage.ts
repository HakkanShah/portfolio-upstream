import * as THREE from 'three';

/**
 * Shared set-up for every hero scene: a renderer sized to its box, a render
 * loop that stops when the box is off screen, the tab is hidden or the scene
 * is paused, and one dispose() that frees everything, the GPU context included.
 */
export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Pointer in normalised device coordinates, and a smoothed copy of it. */
  pointer: THREE.Vector2;
  smooth: THREE.Vector2;
  reduced: boolean;
  coarse: boolean;
  pointerActive: boolean;
  onResize?: (w: number, h: number) => void;
  onFrame(fn: (dt: number, time: number) => void): void;
  setPaused(paused: boolean): void;
  on<K extends keyof HTMLElementEventMap>(target: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void): void;
  add<T extends HTMLElement>(node: T): T;
  dispose(): void;
};

export function makeStage(el: HTMLElement, { fov = 40 }: { fov?: number } = {}): Stage {
  // Phones: fewer pixels and no MSAA (a dense screen is sharp without it), and
  // the default GPU, so a hero animation doesn't drain the battery.
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: true, powerPreference: coarse ? 'default' : 'high-performance' });
  const maxRatio = Math.min(devicePixelRatio, coarse ? 1.5 : 2);
  let ratio = maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  el.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const clock = new THREE.Clock();
  const cleanups: (() => void)[] = [];
  let frame: ((dt: number, time: number) => void) | null = null;
  let raf = 0, visible = true, running = true, paused = false;

  const size = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    stage.onResize?.(w, h);
  };
  const ro = new ResizeObserver(size);
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; loop(); });
  io.observe(el);
  const onVis = () => loop();
  document.addEventListener('visibilitychange', onVis);

  const pointer = new THREE.Vector2(0, 0);
  const smooth = new THREE.Vector2(0, 0);
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    stage.pointerActive = true;
  };
  const onLeave = () => { stage.pointerActive = false; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  canvas.addEventListener('pointerleave', onLeave);

  function loop() {
    cancelAnimationFrame(raf);
    if (!running || paused || !visible || document.hidden) return;
    raf = requestAnimationFrame(tick);
  }
  // Frame-rate guard: if a device can't keep up (average frame over 25 ms
  // for a second), draw fewer pixels, a step at a time, down to 1x. Raised
  // again only after a long run of fast frames, so it never flickers.
  let frames = 0, spent = 0, fast = 0;
  function guard(raw: number) {
    if (raw > 0.2) return;                       // a stall (tab switch, pause), not a slow device
    frames++; spent += raw;
    if (frames < 60) return;
    const avg = spent / frames; frames = 0; spent = 0;
    if (avg > 0.025 && ratio > 1) { ratio = Math.max(1, ratio - 0.25); fast = 0; }
    else if (avg < 0.0125 && ratio < maxRatio && ++fast >= 4) { ratio = Math.min(maxRatio, ratio + 0.25); fast = 0; }
    else return;
    renderer.setPixelRatio(ratio); size();
  }

  function tick() {
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
    guard(raw);
    smooth.lerp(pointer, 1 - Math.pow(0.001, dt));
    frame?.(dt, clock.elapsedTime);
    renderer.render(scene, camera);
    loop();
  }

  const stage: Stage = {
    renderer, scene, camera, pointer, smooth, coarse, pointerActive: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    onFrame(fn) { frame = fn; size(); loop(); },
    setPaused(p) { if (paused === p) return; paused = p; if (!p) { clock.getDelta(); frames = spent = 0; } loop(); },
    on(target, type, fn) {
      target.addEventListener(type, fn as EventListener);
      cleanups.push(() => target.removeEventListener(type, fn as EventListener));
    },
    add(node) { el.appendChild(node); cleanups.push(() => node.remove()); return node; },
    dispose() {
      running = false; cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      cleanups.forEach((f) => f());
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const m = mesh.material;
        for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
          for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
          mat.dispose();
        }
      });
      // Free the GPU context now: browsers allow only ~16 at once, and the
      // hero loops through its scenes, so they would otherwise pile up.
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    },
  };
  return stage;
}

/** Small DOM helper for the overlay controls. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text = ''): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text) n.textContent = text;
  return n;
}

/** The site's headline font (Bangers via next/font), for drawing on canvases. */
export function headlineFont(): string {
  const v = getComputedStyle(document.body).getPropertyValue('--font-bangers').trim();
  return `${v || 'Bangers'}, Impact, sans-serif`;
}

/** Light theme? The dust and the galaxy glow additively, which only works
 *  on a dark ground, so they switch to ink-and-red on the light one. */
export const isLight = () => !document.documentElement.classList.contains('dark');

/** Same-site image through Next's optimiser: AVIF/WebP at a sane width. */
export const optimized = (src: string, w = 640) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
