import * as THREE from 'three';
import { makeStage, h } from './stage';
import type { DeskActions, Scene } from './types';

/**
 * A toon-shaded desk with comic ink outlines. The monitor's screen is a canvas
 * texture holding a real terminal: click (or tap) the desk and type. Left
 * alone, it types a few commands itself.
 */
export function mountDesk(el: HTMLElement, { sections, actions }: { sections: string[]; actions: DeskActions }): Scene {
  const S = makeStage(el, { fov: 34 });
  const { scene, camera, renderer } = S;

  // Three-step toon ramp: the comic look.
  const ramp = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const toon = (c: number) => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp });
  const ink = new THREE.MeshBasicMaterial({ color: 0x0b0a09, side: THREE.BackSide });

  const desk = new THREE.Group(); scene.add(desk);
  function part(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, outline = 0.04) {
    const m = new THREE.Mesh(geo, toon(color)); m.position.set(x, y, z); desk.add(m);
    if (outline) {
      const o = new THREE.Mesh(geo, ink); o.position.copy(m.position);
      geo.computeBoundingBox(); const s = new THREE.Vector3(); geo.boundingBox!.getSize(s);
      o.scale.set(1 + (outline * 2) / s.x, 1 + (outline * 2) / s.y, 1 + (outline * 2) / s.z);
      desk.add(o); m.userData.outline = o;
    }
    return m;
  }
  const B = (w: number, hh: number, d: number) => new THREE.BoxGeometry(w, hh, d);
  part(B(6.4, 0.22, 3), 0xf2c14e, 0, 0, 0);
  for (const [x, z] of [[-2.9, -1.2], [2.9, -1.2], [-2.9, 1.2], [2.9, 1.2]]) part(B(0.24, 2.6, 0.24), 0x2a2623, x, -1.4, z);
  part(B(3.5, 2.25, 0.32), 0xfffdf5, 0, 1.75, -0.55);
  part(B(0.32, 0.55, 0.26), 0xfffdf5, 0, 0.38, -0.62);
  part(B(1.3, 0.08, 0.75), 0xfffdf5, 0, 0.15, -0.55);
  part(B(2.6, 0.12, 0.85), 0x2a2623, -0.1, 0.17, 0.75);
  const keys = new THREE.InstancedMesh(B(0.16, 0.06, 0.16), toon(0xfffdf5), 13 * 4), mtx = new THREE.Matrix4();
  for (let r = 0, i = 0; r < 4; r++) for (let c = 0; c < 13; c++, i++) keys.setMatrixAt(i, mtx.makeTranslation(-1.24 + c * 0.19, 0.25, 0.47 + r * 0.19));
  desk.add(keys);
  part(new THREE.CylinderGeometry(0.3, 0.27, 0.6, 24), 0xdf2626, 2.35, 0.41, 0.55);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 10, 24), toon(0xdf2626)); handle.position.set(2.68, 0.43, 0.55); desk.add(handle);
  part(new THREE.CylinderGeometry(0.36, 0.28, 0.55, 20), 0xdf2626, -2.45, 0.38, -0.5);
  for (const [x, y, z, s] of [[-2.45, 0.95, -0.5, 0.42], [-2.2, 1.25, -0.4, 0.3], [-2.7, 1.2, -0.6, 0.32], [-2.45, 1.5, -0.5, 0.26]]) {
    const leaf = part(new THREE.IcosahedronGeometry(s, 0), 0x22c55e, x, y, z, 0.03); leaf.rotation.set(x, y, z);
    (leaf.userData.outline as THREE.Mesh).rotation.copy(leaf.rotation);
  }
  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(3, 6, 5); scene.add(sun);

  // --- The terminal, drawn on the canvas that is the screen's texture.
  const W = 1024, H = 640, COLS = 52, ROWS = 14;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 1.75, -0.385); desk.add(screen);

  const OK = '#4ade80', ERR = '#f87171', DIM = '#a8a29e', INK = '#fffdf5';
  const lines: [string, string][] = [];
  const say = (color: string, text: string) => {
    // Wrap at word boundaries so nothing runs off the screen.
    let rest = text;
    while (rest.length > COLS) {
      const cut = rest.lastIndexOf(' ', COLS) > 10 ? rest.lastIndexOf(' ', COLS) : COLS;
      lines.push([color, rest.slice(0, cut)]); rest = rest.slice(cut).trimStart();
    }
    lines.push([color, rest]);
  };
  say(DIM, 'Click here and type. Real commands work:');
  say(OK, 'help · ls · cd <section> · whoami · resume');

  const COMMANDS = ['help', 'ls', 'cd', 'whoami', 'pwd', 'resume', 'github', 'linkedin', 'email', 'clear'];
  let input = '';
  function run(cmd: string) {
    const raw = cmd.trim(), c = raw.toLowerCase(), [first, arg = ''] = c.split(/\s+/);
    say(INK, '$ ' + raw);
    input = '';
    if (!c) return;
    actions.onCommand?.(first);
    switch (first) {
      case 'help':
        say(OK, 'ls · cd <section> · whoami · pwd · resume ·'); say(OK, 'github · linkedin · email · clear'); break;
      case 'ls': say(OK, sections.join('  ')); break;
      case 'pwd': say(OK, '~/home'); break;
      case 'whoami': say(OK, 'Hakkan Shah'); say(OK, 'Full Stack AI Engineer at Persist'); say(OK, 'Kolkata, India'); break;
      case 'clear': lines.length = 0; break;
      case 'sudo': say(OK, 'Nice try.'); break;
      case 'resume': say(OK, 'Opening my résumé…'); later(() => { field.blur(); actions.openResume(); }, 350); break;
      case 'github': say(OK, 'Opening GitHub…'); actions.openUrl('https://github.com/HakkanShah'); break;
      case 'linkedin': say(OK, 'Opening LinkedIn…'); actions.openUrl('https://www.linkedin.com/in/hakkan/'); break;
      case 'email': say(OK, 'hakkanparbej@gmail.com'); actions.openUrl('mailto:hakkanparbej@gmail.com'); break;
      case 'cd': {
        const to = arg.replace(/^[~/.]+/, '');
        if (!to || to === 'home') { say(OK, 'Already home.'); break; }
        if (sections.includes(to)) { say(OK, `→ ${to}`); later(() => { field.blur(); actions.goTo(to); }, 350); }
        else say(ERR, `cd: no such section: ${to}. Try ls.`);
        break;
      }
      default:
        if (sections.includes(first)) say(ERR, `Did you mean "cd ${first}"?`);
        else say(ERR, `command not found: ${first}. Try help.`);
    }
  }
  function draw(time: number) {
    g.fillStyle = '#0d0c0b'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1f1c1a'; g.fillRect(0, 0, W, 48);
    ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(30 + i * 30, 24, 9, 0, 7); g.fill(); });
    g.fillStyle = DIM; g.font = '24px ui-monospace, Menlo, Consolas, monospace'; g.fillText('hakkan@portfolio: ~', 140, 32);
    g.font = '30px ui-monospace, Menlo, Consolas, monospace';
    const shown = lines.slice(-ROWS);
    shown.forEach(([c, t], i) => { g.fillStyle = c; g.fillText(t, 28, 98 + i * 36); });
    const y = 98 + shown.length * 36;
    g.fillStyle = OK; g.fillText('➜ ~ $ ', 28, y);
    g.fillStyle = INK; g.fillText(input, 160, y);
    if (Math.floor(time * 2) % 2 === 0) { const w = g.measureText(input).width; g.fillRect(162 + w, y - 25, 15, 32); }
    tex.needsUpdate = true;
  }

  // --- Typing: a hidden input, so phones get their keyboard. A click or tap
  // anywhere on the desk focuses it.
  const hint = S.add(h('div', { class: 'h3d-hint' }));
  const idleHint = `<span>${S.coarse ? 'Tap' : 'Click'} the desk and type a command</span>`;
  hint.innerHTML = idleHint;
  const field = S.add(h('input', {
    type: 'text', class: 'h3d-field', 'aria-label': 'Terminal: type a command, like help', autocomplete: 'off',
    autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', maxlength: '44',
  }));
  let live = false;
  const past: string[] = [];
  let back = 0;
  S.on(field, 'focus', () => { live = true; stopDemo(); input = field.value; hint.innerHTML = '<span>Type a command, then Enter · try <b>help</b></span>'; });
  S.on(field, 'blur', () => { live = false; hint.innerHTML = idleHint; });
  S.on(field, 'input', () => { input = field.value; });
  S.on(field, 'keydown', (e) => {
    if (e.key === 'Enter') { if (field.value.trim()) past.push(field.value); back = 0; run(field.value); field.value = ''; }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      back = Math.max(0, Math.min(past.length, back + (e.key === 'ArrowUp' ? 1 : -1)));
      field.value = input = back ? past[past.length - back] : '';
    } else if (e.key === 'Tab' && field.value.trim()) {
      // Complete a command, or a section after "cd ".
      const v = field.value.toLowerCase(), m = v.match(/^cd\s+(\S*)$/);
      const pool = m ? sections.map((s) => 'cd ' + s) : COMMANDS;
      const hit = pool.find((p) => p.startsWith(v.trim()));
      if (hit) { e.preventDefault(); field.value = input = hit + (m ? '' : ' '); }
    } else if (e.key === 'Escape') field.blur();
  });
  S.on(renderer.domElement, 'click', () => field.focus({ preventScroll: true }));

  // --- Left alone, it types a few commands itself.
  let timers: number[] = [];
  const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
  function stopDemo() { timers.forEach(clearTimeout); timers = []; }
  if (!S.reduced) {
    let t = 700;
    for (const cmd of ['whoami', 'ls']) {
      for (let k = 1; k <= cmd.length; k++) later(() => { if (!live) input = cmd.slice(0, k); }, (t += 90));
      later(() => { if (!live) run(cmd); }, (t += 380));
      t += 900;
    }
  }

  // --- Camera: a reading pose; while typing, it glides up to the monitor
  // until the screen fills the width.
  const near = { pos: new THREE.Vector3(1.5, 2.6, 6.5), look: new THREE.Vector3(0, 1.35, -0.5) };
  const close = { pos: new THREE.Vector3(0, 1.75, 4), look: new THREE.Vector3(0, 1.75, -0.4) };
  S.onResize = (w, hh) => {
    const fit = (width: number) => width / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (w / hh));
    near.pos.z = Math.max(6.2, fit(7.4) * 0.9);
    close.pos.z = -0.385 + Math.max(2.6, fit(3.5));
  };
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  let zoom = 0;
  S.onFrame((dt, time) => {
    zoom += ((live ? 1 : 0) - zoom) * Math.min(1, dt * 3.5);
    const k = zoom * zoom * (3 - 2 * zoom), par = 1 - k;
    pos.lerpVectors(near.pos, close.pos, k); look.lerpVectors(near.look, close.look, k);
    pos.x += S.smooth.x * 0.8 * par; pos.y += S.smooth.y * 0.4 * par;
    camera.position.copy(pos); camera.lookAt(look);
    if (!S.reduced) desk.position.y = Math.sin(time * 1.2) * 0.03 * par;
    draw(time);
  });

  return {
    get busy() { return live; },
    focus() { field.focus({ preventScroll: true }); },
    dispose() { stopDemo(); S.dispose(); },
  };
}
