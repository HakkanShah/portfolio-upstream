import * as THREE from 'three';
import { makeStage, headlineFont, isLight } from './stage';

export type DustShape = 'core' | 'word' | 'galaxy' | 'cube' | 'desk';
export type Dust = {
  /** Jump straight to a shape, no animation. */
  set(name: DustShape): void;
  /** Flow into a shape; resolves when it lands. */
  morph(name: DustShape, seconds?: number): Promise<void>;
  readonly shape: DustShape;
  setPaused(paused: boolean): void;
  setLight(light: boolean): void;
  dispose(): void;
};

/**
 * The red dust every scene is made of. It is the first scene itself (a sphere
 * that spells the name), and between scenes it takes the rough shape of the
 * old one, flows into the rough shape of the next, then hands over.
 */
export function mountDust(el: HTMLElement, { onTap }: { onTap?: () => void } = {}): Dust {
  const S = makeStage(el, { fov: 35 });
  const { scene, camera } = S;
  camera.position.set(0, 0, 13);
  const N = S.coarse || innerWidth < 700 ? 7000 : 13000;
  const rand = (a = 1) => (Math.random() * 2 - 1) * a;
  const out = () => new Float32Array(N * 3);
  const viewWidth = () => 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;

  const SHAPES: Record<DustShape, () => Float32Array> = {
    core() {
      const o = out(), g = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * i, R = 3.1 + rand(0.06);
        o.set([Math.cos(t) * r * R, y * R, Math.sin(t) * r * R], i * 3);
      }
      return o;
    },
    word() {
      const c = document.createElement('canvas'); c.width = 1200; c.height = 300;
      const x = c.getContext('2d')!;
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `230px ${headlineFont()}`; x.fillText('HAKKAN', 600, 160);
      const d = x.getImageData(0, 0, 1200, 300).data, pts: number[] = [];
      let x0 = 1200, x1 = 0, y0 = 300, y1 = 0;
      for (let yy = 0; yy < 300; yy += 2) for (let xx = 0; xx < 1200; xx += 2) if (d[(yy * 1200 + xx) * 4 + 3] > 128) {
        pts.push(xx, yy); x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy);
      }
      const o = out(), k = (Math.min(viewWidth(), 15) * 0.85) / Math.max(1, x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      for (let i = 0; i < N; i++) { const j = ((Math.random() * pts.length) / 2 | 0) * 2; o.set([(pts[j] - cx) * k, -(pts[j + 1] - cy) * k, rand(0.2)], i * 3); }
      return o;
    },
    // Rough silhouettes of the other scenes, as their cameras see them.
    galaxy() {
      const o = out(), e = new THREE.Euler(0.5, 0, 0), v = new THREE.Vector3();
      for (let i = 0; i < N; i++) {
        const r = Math.pow(Math.random(), 1.4) * 5.4, a = ((i % 4) / 4) * Math.PI * 2 + r * 0.75;
        v.set(Math.cos(a) * r + rand(0.3), rand(0.15), Math.sin(a) * r + rand(0.3)).applyEuler(e);
        o.set([v.x, v.y - 0.3, v.z], i * 3);
      }
      return o;
    },
    cube() {
      const o = out(), e = new THREE.Euler(0.5, -0.65, 0), v = new THREE.Vector3(), h = 1.6;
      for (let i = 0; i < N; i++) {
        const f = i % 6, a = rand(h), b = rand(h), s = f % 2 ? -h : h;
        if (f < 2) v.set(s, a, b); else if (f < 4) v.set(a, s, b); else v.set(a, b, s);
        v.applyEuler(e); o.set([v.x, v.y, v.z], i * 3);
      }
      return o;
    },
    desk() {
      const o = out(), e = new THREE.Euler(-0.2, -0.35, 0), v = new THREE.Vector3();
      for (let i = 0; i < N; i++) {
        if (i % 3) v.set(rand(2.6), 0.6 + rand(1.7), rand(0.1));     // the monitor
        else v.set(rand(4), -1.6 + rand(0.08), 1.2 + rand(1.6));     // the desk top
        v.applyEuler(e); o.set([v.x, v.y, v.z], i * 3);
      }
      return o;
    },
  };

  const geo = new THREE.BufferGeometry();
  const rnd = new Float32Array(N); for (let i = 0; i < N; i++) rnd[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(SHAPES.core(), 3));
  geo.setAttribute('aTo', new THREE.BufferAttribute(SHAPES.core(), 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLight: { value: 0 }, uT: { value: 1 }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(99, 99, 0) }, uPush: { value: 0 }, uPx: { value: S.renderer.getPixelRatio() } },
    vertexShader: `
      attribute vec3 aTo; attribute float aRand;
      uniform float uT, uTime, uPush, uPx; uniform vec3 uMouse;
      varying float vR; varying float vGlow;
      void main(){
        float t = clamp(uT * 1.25 - aRand * .25, 0., 1.);
        t = t * t * (3. - 2. * t);
        vec3 p = mix(position, aTo, t);
        float s = sin(t * 3.14159);
        p += vec3(sin(aRand * 40. + uTime), cos(aRand * 30. + uTime * .8), sin(aRand * 20. - uTime)) * (.05 + s * 1.1);
        vec3 d = p - uMouse; float L = length(d);
        float f = smoothstep(1.9, 0., L) * uPush;
        p += normalize(d + 1e-4) * f * 1.4;
        vGlow = f; vR = aRand;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = (2.2 + aRand * 2.6 + f * 4.) * uPx * (9. / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uLight;
      varying float vR; varying float vGlow;
      void main(){
        vec2 c = gl_PointCoord - .5; float d = length(c);
        if (d > .5) discard;
        // Dark ground: red and cream sparks. Light ground: red and ink.
        vec3 hi = mix(vec3(1.,.97,.88), vec3(.12,.1,.09), uLight);
        vec3 col = mix(vec3(.88,.15,.15), hi, smoothstep(.55,.95,vR));
        col = mix(col, mix(vec3(.98,.86,.05), vec3(.85,.45,.02), uLight), vGlow);
        gl_FragColor = vec4(col, smoothstep(.5,.1,d) * mix(.9, .85, uLight));
      }`,
  });
  const setLight = (light: boolean) => {
    mat.uniforms.uLight.value = light ? 1 : 0;
    mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.needsUpdate = true;
  };
  setLight(isLight());
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);

  let t = 1, shape: DustShape = 'core', spin = 0, dur = 1.4;
  let resolve: (() => void) | null = null;
  const pos = geo.attributes.position as THREE.BufferAttribute, to = geo.attributes.aTo as THREE.BufferAttribute;
  const pa = pos.array as Float32Array, ta = to.array as Float32Array;
  // Bake the in-between state into position, so a new morph starts from
  // wherever the dust is now.
  function freeze() {
    if (t < 1) { const k = t * t * (3 - 2 * t); for (let i = 0; i < pa.length; i++) pa[i] += (ta[i] - pa[i]) * k; }
    else pa.set(ta);
  }
  function settle() { const r = resolve; resolve = null; r?.(); }

  let down: [number, number] | null = null;
  const canvas = S.renderer.domElement;
  S.on(canvas, 'pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  S.on(canvas, 'pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) onTap?.(); down = null; });

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  S.onFrame((dt, time) => {
    if (t < 1) { t = Math.min(1, t + dt / dur); if (t === 1) settle(); }
    mat.uniforms.uT.value = t; mat.uniforms.uTime.value = time;
    // Only the sphere turns; the name and the silhouettes face the camera.
    if (shape === 'core' && !S.reduced) spin += dt * 0.18;
    else spin += (Math.round(spin / (Math.PI * 2)) * Math.PI * 2 - spin) * Math.min(1, dt * 3);
    pts.rotation.y = spin + S.smooth.x * (shape === 'core' ? 0.5 : 0.2);
    pts.rotation.x = -S.smooth.y * 0.25;
    ray.setFromCamera(S.pointer, camera);
    if (ray.ray.intersectPlane(plane, hit)) { pts.worldToLocal(hit); mat.uniforms.uMouse.value.copy(hit); }
    mat.uniforms.uPush.value += ((S.pointerActive ? 1 : 0) - mat.uniforms.uPush.value) * 0.1;
  });

  return {
    set(name) { const a = SHAPES[name](); pa.set(a); ta.set(a); pos.needsUpdate = to.needsUpdate = true; t = 1; shape = name; spin = 0; settle(); },
    morph(name, seconds = 1.4) {
      freeze(); ta.set(SHAPES[name]()); pos.needsUpdate = to.needsUpdate = true;
      t = 0; dur = Math.max(0.01, seconds); shape = name;
      settle();
      return new Promise<void>((r) => { resolve = r; });
    },
    get shape() { return shape; },
    setPaused: S.setPaused,
    setLight,
    dispose() { settle(); S.dispose(); },
  };
}
