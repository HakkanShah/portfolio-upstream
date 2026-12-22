import * as THREE from 'three';
import { makeStage, h, headlineFont, optimized, isLight } from './stage';
import type { Scene } from './types';

export type GalaxyProject = { title: string; slug: string; note: string; thumbnail: string };

type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> & {
  userData: GalaxyProject & { angle: number; r: number; y: number; scale: number };
};

/**
 * Project galaxy: a spiral of stars with project cards orbiting in its plane.
 * The cards always face the camera. Drag to spin it (with inertia); tap a card
 * to open it.
 */
export function mountGalaxy(el: HTMLElement, { projects, onOpen }: { projects: GalaxyProject[]; onOpen: (slug: string) => void }): Scene {
  const S = makeStage(el, { fov: 38 });
  const { scene, camera, renderer } = S;
  camera.position.set(0, 3.2, 12.5);
  camera.lookAt(0, -0.3, 0);

  // --- Stars
  const N = S.coarse ? 11000 : 20000, ARMS = 4, light = isLight();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  // Dark ground: a glowing yellow-to-red spiral. Light ground: ink and red.
  const inner = new THREE.Color(light ? 0xb91c1c : 0xfbdb0e), mid = new THREE.Color(light ? 0xdf2626 : 0xdf2626), outer = new THREE.Color(light ? 0x3a3330 : 0x7c6f66), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = Math.pow(Math.random(), 1.6) * 7.5, arm = ((i % ARMS) / ARMS) * Math.PI * 2, a = arm + r * 0.75;
    const sc = (0.35 + r * 0.07) * Math.pow(Math.random(), 2.2);
    const rx = (Math.random() - 0.5) * sc * 3, ry = (Math.random() - 0.5) * sc * (1.6 - r * 0.12), rz = (Math.random() - 0.5) * sc * 3;
    pos.set([Math.cos(a) * r + rx, ry, Math.sin(a) * r + rz], i * 3);
    const k = r / 7.5; c.copy(inner).lerp(mid, Math.min(1, k * 2)).lerp(outer, Math.max(0, k * 1.6 - 0.6));
    col.set([c.r, c.g, c.b], i * 3); size[i] = 0.6 + Math.random() * 1.6;
  }
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  gGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const gMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSize; uniform float uPx; varying vec3 vC;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = aSize * uPx * (14. / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); if(d>.5) discard; gl_FragColor = vec4(vC, smoothstep(.5,0.,d)); }`,
  });
  const galaxy = new THREE.Group(); scene.add(galaxy);
  galaxy.add(new THREE.Points(gGeo, gMat));
  const glow = document.createElement('canvas'); glow.width = glow.height = 128;
  const gg = glow.getContext('2d')!, gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
  if (light) { gr.addColorStop(0, 'rgba(223,38,38,.45)'); gr.addColorStop(0.4, 'rgba(223,38,38,.12)'); gr.addColorStop(1, 'rgba(223,38,38,0)'); }
  else { gr.addColorStop(0, 'rgba(255,230,120,.9)'); gr.addColorStop(0.35, 'rgba(223,38,38,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
  gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glow), blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false }));
  core.scale.set(5, 5, 1); galaxy.add(core);

  // --- Project cards: canvases with a comic frame and a title strip.
  const font = headlineFont();
  const images: HTMLImageElement[] = [];
  const cards = projects.map((p, i) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 360;
    const g = cv.getContext('2d')!, tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const paint = (im: HTMLImageElement | null) => {
      g.fillStyle = '#0b0a09'; g.fillRect(0, 0, 512, 360);
      g.fillStyle = '#fffdf5'; g.fillRect(8, 8, 496, 344);
      if (im) {
        // Cover-fit the screenshot into the 16:9 window.
        const s = Math.max(480 / im.naturalWidth, 270 / im.naturalHeight), w = 480 / s, hh = 270 / s;
        g.drawImage(im, (im.naturalWidth - w) / 2, 0, w, hh, 16, 16, 480, 270);
      } else { g.fillStyle = '#2a2623'; g.fillRect(16, 16, 480, 270); }
      g.fillStyle = '#0b0a09'; g.fillRect(16, 286, 480, 4);
      g.font = `44px ${font}`; g.textBaseline = 'middle'; g.fillText(p.title.toUpperCase(), 28, 322, 410);
      g.fillStyle = '#df2626'; g.fillRect(452, 306, 32, 32); g.fillStyle = '#fff'; g.font = 'bold 26px system-ui'; g.fillText('↗', 456, 323);
      tex.needsUpdate = true;
    };
    paint(null);
    const im = new Image(); im.decoding = 'async';
    im.onload = () => document.fonts.ready.then(() => paint(im));
    im.src = optimized(p.thumbnail); images.push(im);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.44), new THREE.MeshBasicMaterial({ map: tex, transparent: true })) as unknown as Card;
    m.userData = { ...p, angle: (i / projects.length) * Math.PI * 2, r: 3.7 + (i % 2) * 0.8, y: ((i % 3) - 1) * 0.35, scale: 1 };
    scene.add(m);
    return m;
  });

  // --- The opened card
  const hint = S.add(h('div', { class: 'h3d-hint' }));
  hint.innerHTML = '<span>Drag to spin</span><span>Tap a card to open it</span>';
  let overlay: HTMLDivElement | null = null;
  const close = () => { overlay?.remove(); overlay = null; };
  function open(card: Card) {
    close();
    const d = card.userData;
    overlay = S.add(h('div', { class: 'h3d-card', role: 'dialog', 'aria-label': d.title }));
    overlay.append(h('h3', {}, d.title), h('p', {}, d.note));
    const row = overlay.appendChild(h('div', { class: 'h3d-row' }));
    const a = row.appendChild(h('a', { href: `/projects/${d.slug}` }, 'Open project'));
    a.addEventListener('click', (e) => { e.preventDefault(); onOpen(d.slug); });
    const x = row.appendChild(h('button', { type: 'button', class: 'ghost' }, 'Close'));
    x.addEventListener('click', close);
    overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    a.focus({ preventScroll: true });
  }

  // --- Drag to spin, tap to open
  const ray = new THREE.Raycaster();
  let angle = 0, vel = 0, hover: Card | null = null;
  let drag: { x: number; sx: number; sy: number; moved: boolean } | null = null;
  S.on(renderer.domElement, 'pointerdown', (e) => { drag = { x: e.clientX, sx: e.clientX, sy: e.clientY, moved: false }; });
  S.on(renderer.domElement, 'pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    vel = dx * 0.006; angle += vel;
  });
  S.on(renderer.domElement, 'pointerup', () => {
    if (drag && !drag.moved) {
      ray.setFromCamera(S.pointer, camera);
      const hit = ray.intersectObjects(cards)[0];
      if (hit) open(hit.object as Card); else close();
    }
    drag = null;
  });
  S.on(renderer.domElement, 'pointercancel', () => { drag = null; });
  // Back the camera off until the whole ring of cards fits the width.
  S.onResize = (w, hh) => {
    const z = Math.max(13.5, 12.4 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (w / hh)));
    camera.position.set(0, 3.4 + (z - 13.5) * 0.25, z); camera.lookAt(0, -0.3, 0);
  };

  const tilt = 0.32, v = new THREE.Vector3(), tiltEuler = new THREE.Euler();
  S.onFrame((dt, time) => {
    if (!drag) { vel *= 0.95; angle += vel + (S.reduced ? 0 : dt * 0.08); }
    galaxy.rotation.set(tilt + S.smooth.y * 0.08, angle, 0);
    galaxy.position.x = S.smooth.x * 0.3;
    ray.setFromCamera(S.pointer, camera);
    const hit = S.pointerActive && !S.coarse ? (ray.intersectObjects(cards)[0]?.object as Card | undefined) ?? null : null;
    if (hit !== hover) { hover = hit; renderer.domElement.style.cursor = hit ? 'pointer' : 'grab'; }
    tiltEuler.set(galaxy.rotation.x, 0, 0);
    for (const m of cards) {
      const d = m.userData, a = d.angle + angle * 1.15;
      v.set(Math.cos(a) * d.r, d.y + Math.sin(time * 0.8 + d.angle) * 0.12, Math.sin(a) * d.r).applyEuler(tiltEuler);
      v.x += galaxy.position.x;
      m.position.copy(v);
      m.quaternion.copy(camera.quaternion);
      d.scale += ((m === hover ? 1.18 : 1) - d.scale) * 0.15;
      m.scale.setScalar(d.scale);
      // Cards passing behind the core fade back.
      m.material.opacity = THREE.MathUtils.clamp(0.45 + (v.z + 2) * 0.18, 0.45, 1);
      m.renderOrder = Math.round(v.z * 10) + 100;
    }
  });

  return {
    get busy() { return !!overlay; },
    dispose() { images.forEach((im) => { im.onload = null; im.src = ''; }); S.dispose(); },
  };
}
