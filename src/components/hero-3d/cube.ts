import * as THREE from 'three';
import { makeStage, h, headlineFont } from './stage';
import type { Scene, SkillFace } from './types';

type FaceKey = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';
type Move = { axis: number; layer: number; dir: number; speed?: number; undo?: boolean; t?: number; parts?: THREE.Object3D[] };

/**
 * A playable Rubik's cube where each face is a skill area. Drag to spin it,
 * tap a face to turn it and see that stack; Scramble, and Solve (which plays
 * the move history backwards).
 */
export function mountCube(el: HTMLElement, { faces }: { faces: Record<FaceKey, SkillFace> }): Scene {
  const S = makeStage(el, { fov: 32 });
  const { scene, camera, renderer } = S;
  camera.position.set(0, 0, 13);

  const cube = new THREE.Group(); scene.add(cube);
  cube.rotation.set(0.5, -0.65, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(4, 6, 8); scene.add(sun);
  // A red rim light from behind, so the dark body reads against the panel.
  const rim = new THREE.DirectionalLight(0xdf2626, 2.5); rim.position.set(-6, -2, -6); scene.add(rim);

  const GAP = 1.04, AXES = ['x', 'y', 'z'] as const;
  const COLORS: Record<FaceKey, number> = { px: 0xdf2626, nx: 0xff8a00, py: 0xfffdf5, ny: 0xfbdb0e, pz: 0x22c55e, nz: 0x3b82f6 };
  const body = new THREE.MeshStandardMaterial({ color: 0x2b2725, roughness: 0.55 });
  const boxGeo = new THREE.BoxGeometry(0.98, 0.98, 0.98);
  const shape = new THREE.Shape(), r = 0.12, a = 0.4;
  shape.moveTo(-a + r, -a); shape.lineTo(a - r, -a); shape.quadraticCurveTo(a, -a, a, -a + r); shape.lineTo(a, a - r); shape.quadraticCurveTo(a, a, a - r, a);
  shape.lineTo(-a + r, a); shape.quadraticCurveTo(-a, a, -a, a - r); shape.lineTo(-a, -a + r); shape.quadraticCurveTo(-a, -a, -a + r, -a);
  const roundGeo = new THREE.ShapeGeometry(shape);
  const mats = {} as Record<FaceKey, THREE.MeshStandardMaterial>;
  for (const k of Object.keys(COLORS) as FaceKey[]) mats[k] = new THREE.MeshStandardMaterial({ color: COLORS[k], roughness: 0.35 });

  // Centre stickers never leave their face, so each carries its skill area.
  const font = headlineFont();
  const centreMat = (k: FaceKey) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d')!;
    g.fillStyle = '#' + COLORS[k].toString(16).padStart(6, '0'); g.fillRect(0, 0, 256, 256);
    g.fillStyle = ['py', 'ny', 'pz'].includes(k) ? '#121110' : '#fffdf5'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const t = faces[k].label; g.font = `${t.length > 4 ? 92 : 128}px ${font}`; g.fillText(t, 128, 136, 236);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
  };
  const FACES: [FaceKey, number[], [number, number, number]][] = [
    ['px', [1, 0, 0], [0, Math.PI / 2, 0]], ['nx', [-1, 0, 0], [0, -Math.PI / 2, 0]],
    ['py', [0, 1, 0], [-Math.PI / 2, 0, 0]], ['ny', [0, -1, 0], [Math.PI / 2, 0, 0]],
    ['pz', [0, 0, 1], [0, 0, 0]], ['nz', [0, 0, -1], [0, Math.PI, 0]],
  ];
  const cubies: THREE.Mesh[] = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const c = new THREE.Mesh(boxGeo, body); c.position.set(x * GAP, y * GAP, z * GAP);
    for (const [k, n, rot] of FACES) {
      if ((n[0] && n[0] !== x) || (n[1] && n[1] !== y) || (n[2] && n[2] !== z)) continue;
      const isCentre = [x, y, z].filter((q) => q === 0).length === 2;
      const geo = isCentre ? new THREE.ShapeGeometry(shape) : roundGeo;
      if (isCentre) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.8 + 0.5, uv.getY(i) / 0.8 + 0.5); }
      const st = new THREE.Mesh(geo, isCentre ? centreMat(k) : mats[k]);
      st.position.set(n[0] * 0.495, n[1] * 0.495, n[2] * 0.495); st.rotation.set(...rot);
      st.userData = { sticker: true, face: k };
      c.add(st);
    }
    cube.add(c); cubies.push(c);
  }

  // --- Moves: axis 0/1/2, layer -1/0/1, dir ±1, animated one at a time.
  const queue: Move[] = [], history: Move[] = [];
  let turning: Move | null = null;
  const pivot = new THREE.Object3D(); cube.add(pivot);
  const at = (o: THREE.Object3D, ax: number) => Math.round(o.position[AXES[ax]] / GAP);
  function startMove(m: Move) {
    pivot.rotation.set(0, 0, 0); pivot.updateMatrixWorld();
    m.parts = cubies.filter((c) => at(c, m.axis) === m.layer);
    m.parts.forEach((c) => pivot.attach(c));
    m.t = 0; turning = m;
  }
  const snap = new THREE.Matrix4();
  function endMove(m: Move) {
    pivot.rotation[AXES[m.axis]] = (m.dir * Math.PI) / 2;
    pivot.updateMatrixWorld();
    for (const c of m.parts!) {
      cube.attach(c);
      c.position.set(Math.round(c.position.x / GAP) * GAP, Math.round(c.position.y / GAP) * GAP, Math.round(c.position.z / GAP) * GAP);
      // Snap to an exact quarter-turn so rounding error never builds up.
      snap.makeRotationFromQuaternion(c.quaternion);
      for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) snap.elements[i] = Math.round(snap.elements[i]);
      c.quaternion.setFromRotationMatrix(snap);
    }
    if (!m.undo) history.push(m);
    turning = null; count.textContent = `${history.length} ${history.length === 1 ? 'move' : 'moves'}`;
  }
  const push = (axis: number, layer: number, dir: number, opts: Partial<Move> = {}) => queue.push({ axis, layer, dir, ...opts });

  // --- Controls and the skill bubble
  const ui = S.add(h('div', { class: 'h3d-ui' }));
  const count = ui.appendChild(h('span', { class: 'h3d-tag', 'aria-live': 'polite' }, '0 moves'));
  const scr = ui.appendChild(h('button', { type: 'button' }, 'Scramble'));
  const sol = ui.appendChild(h('button', { type: 'button' }, 'Solve'));
  const hint = S.add(h('div', { class: 'h3d-hint' }));
  hint.innerHTML = '<span>Drag to spin</span><span>Tap a face to see that stack</span>';
  const bubble = S.add(h('div', { class: 'h3d-bubble', role: 'status', hidden: '' }));
  S.on(scr, 'click', () => { for (let i = 0; i < 18; i++) push((Math.random() * 3) | 0, Math.random() < 0.5 ? -1 : 1, Math.random() < 0.5 ? 1 : -1, { speed: 9 }); });
  S.on(sol, 'click', () => {
    queue.length = 0;
    for (let i = history.length - 1; i >= 0; i--) { const m = history[i]; push(m.axis, m.layer, -m.dir, { undo: true, speed: 7 }); }
    history.length = 0;
  });
  function showFace(k: FaceKey) {
    const f = faces[k];
    bubble.replaceChildren(h('b', {}, f.title), ...f.items.map((s) => h('span', {}, s)));
    bubble.hidden = false;
    // It covers part of the cube on small screens, so it steps aside on its own.
    clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => { bubble.hidden = true; }, 5000);
  }
  let bubbleTimer = 0;

  // --- Drag spins it (with inertia); a tap turns the tapped face.
  const ray = new THREE.Raycaster();
  let drag: { x: number; y: number; sx: number; sy: number; moved: boolean } | null = null;
  let vel = { x: 0, y: 0 };
  const qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const spin = (dx: number, dy: number) => { qy.setFromAxisAngle(Y, dx); qx.setFromAxisAngle(X, dy); cube.quaternion.premultiply(qy).premultiply(qx); };
  S.on(renderer.domElement, 'pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }; });
  S.on(renderer.domElement, 'pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    vel = { x: dx * 0.008, y: dy * 0.008 }; spin(vel.x, vel.y);
  });
  S.on(renderer.domElement, 'pointercancel', () => { drag = null; });
  S.on(renderer.domElement, 'pointerup', () => {
    if (drag && !drag.moved) {
      ray.setFromCamera(S.pointer, camera);
      const hit = ray.intersectObjects(cubies, true).find((i) => i.object.userData.sticker);
      if (hit) {
        // The tapped sticker's normal, in the cube's own axes, picks the layer.
        const n = new THREE.Vector3(0, 0, 1).applyQuaternion(hit.object.getWorldQuaternion(new THREE.Quaternion()));
        n.applyQuaternion(cube.getWorldQuaternion(new THREE.Quaternion()).invert());
        const abs = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], axis = abs.indexOf(Math.max(...abs)), sign = Math.sign([n.x, n.y, n.z][axis]);
        // Which skill area is this? The centre sticker on that side says.
        const centre = cubies.find((c) => at(c, axis) === sign && [0, 1, 2].every((q) => q === axis || at(c, q) === 0));
        const face = centre?.children.find((ch) => ch.userData.face)?.userData.face as FaceKey | undefined;
        if (face) showFace(face);
        push(axis, sign, -sign, { speed: 6 });
      }
    }
    drag = null;
  });
  S.onResize = (w, hh) => { camera.position.z = w / hh < 0.9 ? 15.5 : 12.5; };

  // A short flourish that undoes itself, so the labels end upright.
  if (!S.reduced) for (const [ax, l, d] of [[0, 1, 1], [1, -1, 1], [1, -1, -1], [0, 1, -1]]) push(ax, l, d, { speed: 4, undo: true });
  S.onFrame((dt, time) => {
    if (!turning && queue.length) startMove(queue.shift()!);
    const m = turning as Move | null;
    if (m) {
      m.t = Math.min(1, m.t! + dt * (m.speed || 5));
      const k = m.t < 0.5 ? 2 * m.t * m.t : 1 - Math.pow(-2 * m.t + 2, 2) / 2;
      pivot.rotation.set(0, 0, 0); pivot.rotation[AXES[m.axis]] = (m.dir * k * Math.PI) / 2;
      if (m.t >= 1) endMove(m);
    }
    if (!drag) {
      vel.x *= 0.94; vel.y *= 0.94; spin(vel.x, vel.y);
      if (!S.reduced && Math.abs(vel.x) < 0.001) spin(dt * 0.25, 0);
    }
    cube.position.y = S.reduced ? 0 : Math.sin(time * 1.3) * 0.08;
  });

  return { busy: false, dispose() { clearTimeout(bubbleTimer); S.dispose(); } };
}
