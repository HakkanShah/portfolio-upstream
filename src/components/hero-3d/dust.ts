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

  let wordCache: { key: number; data: Float32Array } | null = null;
  const SHAPES: Record<DustShape, () => Float32Array> = {
    // The sphere: an even shell (most of the dust), a faint haze inside it
    // for volume, and a loose atmosphere of dust just outside it.
    core() {
      const o = out(), g = Math.PI * (3 - Math.sqrt(5)), shell = Math.round(N * 0.8), haze = Math.round(N * 0.1);
      const v = new THREE.Vector3();
      for (let i = 0; i < N; i++) {
        if (i < shell) {
          const y = 1 - (i / (shell - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * i, R = 3.1 + rand(0.05);
          v.set(Math.cos(t) * r * R, y * R, Math.sin(t) * r * R);
        } else if (i < shell + haze) {
          v.randomDirection().multiplyScalar(3 * Math.cbrt(Math.random()) * 0.92);
        } else {
          v.randomDirection().multiplyScalar(3.3 + Math.pow(Math.random(), 2) * 0.85);
        }
        o.set([v.x, v.y, v.z], i * 3);
      }
      return o;
    },
    word() {
      const key = Math.round(Math.min(viewWidth(), 15) * 10);
      if (wordCache?.key === key) return wordCache.data.slice();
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
      wordCache = { key, data: o.slice() };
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
    uniforms: {
      uLight: { value: 0 }, uT: { value: 1 }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(99, 99, 0) },
      uPush: { value: 0 }, uPx: { value: S.renderer.getPixelRatio() }, uBreath: { value: 1 }, uCamZ: { value: camera.position.z },
    },
    vertexShader: `
      attribute vec3 aTo; attribute float aRand;
      uniform float uT, uTime, uPush, uPx, uBreath, uCamZ; uniform vec3 uMouse;
      varying float vR; varying float vGlow; varying float vFront; varying float vSpark;
      void main(){
        float t = clamp(uT * 1.25 - aRand * .25, 0., 1.);
        t = t * t * (3. - 2. * t);
        vec3 p = mix(position, aTo, t);
        // The sphere breathes: a slow ripple across its surface.
        p *= 1. + uBreath * .028 * sin(uTime * 1.1 + p.y * 1.3 + p.x * .7);
        float s = sin(t * 3.14159);
        p += vec3(sin(aRand * 40. + uTime), cos(aRand * 30. + uTime * .8), sin(aRand * 20. - uTime)) * (.035 + s * 1.1);
        vec3 d = p - uMouse; float L = length(d);
        float f = smoothstep(1.9, 0., L) * uPush;
        p += normalize(d + 1e-4) * f * 1.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        // Depth: the far side is smaller and dimmer, so it reads as a solid.
        vFront = smoothstep(uCamZ + 3.3, uCamZ - .3, -mv.z);
        // About one in thirty is a spark: bigger, brighter, twinkling.
        vSpark = step(.968, aRand) * (.55 + .45 * sin(uTime * 2.6 + aRand * 91.));
        vGlow = f; vR = aRand;
        float size = (2.3 + aRand * 2.4 + vSpark * 2.6 + f * 4.) * mix(.72, 1.1, vFront);
        gl_PointSize = size * uPx * (9. / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uLight;
      varying float vR; varying float vGlow; varying float vFront; varying float vSpark;
      void main(){
        vec2 c = gl_PointCoord - .5; float d = length(c);
        if (d > .5) discard;
        // A round particle with a soft edge and a brighter centre.
        float k = 1. - d * 2.;
        float a = smoothstep(.5, .12, d);
        // Dark ground: red embers and cream sparks. Light ground: red and ink.
        vec3 hi = mix(vec3(1.,.95,.84), vec3(.12,.1,.09), uLight);
        vec3 col = mix(vec3(.9,.16,.14), hi, smoothstep(.6,.97,vR));
        col = mix(col, mix(vec3(1.,.97,.86), vec3(.75,.08,.08), uLight), vSpark);
        col = mix(col, mix(vec3(.98,.86,.05), vec3(.85,.45,.02), uLight), vGlow);
        // Hot white centres on the dark ground only.
        col += (1. - uLight) * pow(k, 4.) * .22;
        float alpha = a * mix(.5, 1., vFront) * mix(.95, .9, uLight) + vSpark * k * .3;
        gl_FragColor = vec4(col, clamp(alpha, 0., 1.));
      }`,
  });
  let haloMax = 0.5;
  const setLight = (light: boolean) => {
    mat.uniforms.uLight.value = light ? 1 : 0;
    mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.needsUpdate = true;
    haloMax = light ? 0.2 : 0.45;
  };
  setLight(isLight());
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);

  // A faint halo behind the sphere: depth on the dark ground, a blush on the
  // light one. It fades out while the dust is any other shape.
  const halo = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(223,38,38,.55)'); gr.addColorStop(0.45, 'rgba(223,38,38,.16)'); gr.addColorStop(1, 'rgba(223,38,38,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true, opacity: 0 });
    const sp = new THREE.Sprite(m); sp.scale.set(10.5, 10.5, 1); sp.position.z = -3.5; sp.renderOrder = -1;
    scene.add(sp); return sp;
  })();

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
    mat.uniforms.uT.value = t; mat.uniforms.uTime.value = S.reduced ? 0 : time;
    mat.uniforms.uPx.value = S.renderer.getPixelRatio();
    const core = shape === 'core' ? 1 : 0;
    mat.uniforms.uBreath.value += (core * (S.reduced ? 0 : 1) - mat.uniforms.uBreath.value) * Math.min(1, dt * 3);
    const hm = halo.material as THREE.SpriteMaterial;
    hm.opacity += (core * haloMax - hm.opacity) * Math.min(1, dt * 2.5);
    halo.visible = hm.opacity > 0.005;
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
