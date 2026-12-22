'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import heroPhoto from '@/assets/hakkan-shah.jpg';
import { PROJECTS, SKILLS } from '@/lib/data';
import { projectSlug } from '@/lib/seo';
import { track } from '@/lib/analytics/track';
import type { Dust } from './dust';
import type { Scene, SceneKey, SkillFace } from './types';

/**
 * The hero's 3D panel. Four scenes (the core, a galaxy of projects, a Rubik's
 * cube of skills, a desk with a working terminal) play one after another,
 * dissolving through red dust. Hover or touch it and the show waits while the
 * visitor plays; the strip under it jumps straight to any scene.
 *
 * Nothing 3D loads until the page has painted and the browser is idle, so the
 * name above stays the first thing on screen. three.js arrives with the dust,
 * and each scene's code only when that scene comes up.
 */
const ORDER: SceneKey[] = ['core', 'galaxy', 'cube', 'desk'];
const LABELS: Record<SceneKey, string> = { core: 'Core', galaxy: 'Projects', cube: 'Skills', desk: 'Terminal' };
const SECONDS = 7.5;            // how long each scene plays
const TOUCH_HOLD = 5000;        // phones: carry on this long after the last touch
const FLOW = 1.3;               // seconds of dust between scenes
const SECTIONS = ['about', 'experience', 'projects', 'github', 'skills', 'education', 'certifications', 'contact'];

const skill = (name: string, extra: string[] = []) => [...extra, ...(SKILLS.find((s) => s.name === name)?.skills.map((s) => s.name) ?? [])];
const FACES: Record<'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz', SkillFace> = {
  px: { label: 'AI', title: 'AI Engineering', items: skill('AI Engineering') },
  nx: { label: 'FRONT', title: 'Frontend', items: skill('Frontend') },
  py: { label: 'BACK', title: 'Backend', items: skill('Backend') },
  ny: { label: 'DATA', title: 'Databases', items: skill('Database') },
  pz: { label: '3D·UI', title: '3D & UI', items: skill('UI/UX', ['Three.js', 'WebGL']) },
  nz: { label: 'MOBILE', title: 'Desktop & Mobile', items: skill('Desktop & Mobile') },
};
const GALAXY = PROJECTS.slice(0, 8).map((p) => ({ title: p.title, slug: projectSlug(p), note: p.description, thumbnail: p.thumbnail }));

export default function HeroStage({ onResume }: { onResume: () => void }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const jumpRef = useRef<(i: number) => void>(() => {});
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [touchFirst, setTouchFirst] = useState(false);

  // Fresh callbacks for the scenes without restarting the show.
  const resumeRef = useRef(onResume);
  resumeRef.current = onResume;
  const routerRef = useRef(router);
  routerRef.current = router;

  useEffect(() => {
    const stage = stageRef.current!, dustEl = dustRef.current!, sceneEl = sceneRef.current!, trackEl = trackRef.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTouchFirst(matchMedia('(hover: none)').matches);
    let alive = true, dust: Dust | null = null, scene: Scene | null = null;
    let mode: SceneKey = 'core', at = 0, progress = 0, switching = false, wordShown = false;
    let pending: number | null = null, focusWhenReady = false, raf = 0;
    const show = (el: HTMLElement, on: boolean) => { el.dataset.on = on ? '1' : '0'; };
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const actions = {
      goTo(section: string) {
        const el = document.getElementById(section);
        if (!el) return false;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' });
        return true;
      },
      openResume() { track({ type: 'resume', via: 'terminal', kind: 'preview' }); resumeRef.current(); },
      openUrl(url: string) { if (url.startsWith('mailto:')) window.location.href = url; else window.open(url, '_blank', 'noopener,noreferrer'); },
      onCommand(command: string) { track({ type: 'terminal_command', command }); },
    };
    // Each scene's code is its own chunk; import() caches, so warming one
    // early makes the real mount instant.
    const code = { galaxy: () => import('./galaxy'), cube: () => import('./cube'), desk: () => import('./desk') };
    // Loading the code can overlap the dust's flow; mounting waits for it.
    const load: Record<Exclude<SceneKey, 'core'>, () => Promise<() => Scene>> = {
      galaxy: async () => { const m = await code.galaxy(); return () => m.mountGalaxy(sceneEl, { projects: GALAXY, onOpen: (slug) => routerRef.current.push(`/projects/${slug}`) }); },
      cube: async () => { const m = await code.cube(); return () => m.mountCube(sceneEl, { faces: FACES }); },
      desk: async () => { const m = await code.desk(); return () => m.mountDesk(sceneEl, { sections: SECTIONS, actions }); },
    };
    const warmed = new Set<SceneKey>();
    const warm = (k: SceneKey) => { if (k === 'core' || warmed.has(k)) return; warmed.add(k); void code[k]().catch(() => {}); };

    /** One scene to the next, through the dust: the old scene turns into dust
     *  shaped like it, the dust flows into the next one's shape, and it takes over. */
    async function go(i: number) {
      if (!dust) return;
      switching = true; at = i; setIdx(i);
      const next = ORDER[i], flow = reduced ? 0.01 : FLOW;
      if (mode !== 'core') {
        dust.setPaused(false); dust.set(mode);
        show(dustEl, true); show(sceneEl, false);
        const old = scene; scene = null; setTimeout(() => old?.dispose(), 480);
      }
      mode = next;
      const loading = next === 'core' ? null : load[next]();
      // Errors surface below; keep this one from being reported as unhandled first.
      loading?.catch(() => {});
      await dust.morph(next === 'core' ? 'core' : next, flow);
      try {
        if (loading) {
          const mount = await loading;
          if (!alive) return;
          sceneEl.replaceChildren();
          scene = mount();
          await wait(80);
          show(sceneEl, true); show(dustEl, false);
          setTimeout(() => { if (mode === next) dust?.setPaused(true); }, 500);   // hidden dust stops drawing
          if (focusWhenReady) { focusWhenReady = false; scene.focus?.(); }
        }
      } catch {
        // A scene that can't start is skipped; the dust carries on.
        mode = 'core'; show(dustEl, true); show(sceneEl, false); void dust.morph('core', flow);
      }
      wordShown = false; progress = 0; switching = false;
      if (pending !== null && pending !== at) { const p = pending; pending = null; void go(p); } else pending = null;
    }
    jumpRef.current = (i: number) => {
      if (!dust) return;
      if (switching) { pending = i; setIdx(i); return; }
      if (i === at) { progress = 0; return; }
      void go(i);
    };

    // --- Is the visitor playing? A mouse inside, a recent touch, keyboard
    // focus inside (a click's leftover focus doesn't count), typing at the
    // desk, or a project card open.
    let hovering = false, lastTouch = -1e9;
    const onEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') hovering = true; };
    const onLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') { hovering = false; progress = Math.min(progress, 0.7); } };
    const onTouch = (e: PointerEvent) => { if (e.pointerType !== 'mouse') lastTouch = performance.now(); };
    const onMove = (e: PointerEvent) => { if (e.pointerType !== 'mouse' && e.buttons) lastTouch = performance.now(); };
    const onFocusOut = () => { progress = Math.min(progress, 0.7); };
    stage.addEventListener('pointerenter', onEnter);
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('pointerdown', onTouch);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('focusout', onFocusOut);
    const isPlaying = () => hovering || performance.now() - lastTouch < TOUCH_HOLD
      || !!stage.querySelector(':focus-visible') || !!scene?.busy;

    // --- Only count time while the panel is on screen and the tab is visible.
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: 0.25 });
    io.observe(stage);

    let last = performance.now(), wasPlaying = false;
    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      const p = isPlaying();
      if (p !== wasPlaying) { wasPlaying = p; setPlaying(p); stage.classList.toggle('is-playing', p); }
      if (dust && !switching && onScreen && !document.hidden && !p && !reduced) {
        progress += dt / SECONDS;
        // The core spells the name halfway through its turn.
        if (mode === 'core' && !wordShown && progress > 0.45) { wordShown = true; void dust.morph('word', 1.2); }
        // Fetch the next scene's code early, so the switch never waits on the network.
        if (progress > 0.6) warm(ORDER[(at + 1) % ORDER.length]);
        if (progress >= 1) void go((at + 1) % ORDER.length);
      }
      trackEl.style.setProperty('--p', String(switching ? 0 : Math.min(progress, 1)));
      raf = requestAnimationFrame(tick);
    }

    // Ctrl+` (or ⌘+`) opens the terminal, as it always has on this site.
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '`') {
        e.preventDefault();
        stage.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
        if (mode === 'desk' && scene && !switching) scene.focus?.();
        else { focusWhenReady = true; jumpRef.current(3); }
      }
    };
    window.addEventListener('keydown', onKey);

    // Theme toggled: the dust recolours in place; a scene on screen is
    // rebuilt in the new palette (there is no transition to wait for).
    const themeWatch = new MutationObserver(() => {
      const light = !document.documentElement.classList.contains('dark');
      dust?.setLight(light);
      if (scene && !switching && mode !== 'core') {
        const k = mode;
        scene.dispose(); scene = null;
        void load[k]().then((mount) => { if (alive && mode === k && !switching) { sceneEl.replaceChildren(); scene = mount(); } });
      }
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // --- Start once the page has painted and the browser is idle.
    const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
    const start = async () => {
      if (!alive) return;
      if (!webgl) { setFailed(true); return; }
      try {
        const { mountDust } = await import('./dust');
        if (!alive) return;
        dust = mountDust(dustEl, { onTap: () => dust && mode === 'core' && void dust.morph(dust.shape === 'word' ? 'core' : 'word', 1) });
        setReady(true);
        raf = requestAnimationFrame(tick);
      } catch { setFailed(true); }
    };
    // Safari has no requestIdleCallback.
    const hasIdle = typeof window.requestIdleCallback === 'function';
    const idle = hasIdle ? window.requestIdleCallback(() => void start(), { timeout: 1500 }) : window.setTimeout(() => void start(), 400);

    return () => {
      alive = false;
      if (hasIdle) window.cancelIdleCallback(idle); else clearTimeout(idle);
      cancelAnimationFrame(raf); io.disconnect(); themeWatch.disconnect();
      window.removeEventListener('keydown', onKey);
      stage.removeEventListener('pointerenter', onEnter);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('pointerdown', onTouch);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('focusout', onFocusOut);
      scene?.dispose(); dust?.dispose();
    };
  }, []);

  const invite = touchFirst ? 'Touch it to play' : 'Hover to play with it';
  return (
    <div className="w-full">
      <div
        ref={stageRef}
        role="region"
        aria-label="Interactive 3D showcase. It plays by itself; hover or touch it to play, or pick a scene below."
        className="h3d no-custom-cursor relative w-full h-[clamp(320px,92vw,440px)] lg:h-[clamp(460px,64vh,600px)]"
      >
        <div ref={sceneRef} className="h3d-layer" data-on="0" />
        <div ref={dustRef} className="h3d-layer" />
        {!ready && !failed && <div className="h3d-loading" aria-hidden="true" />}
        {failed && (
          <Image src={heroPhoto} alt="Hakkan Shah" fill sizes="(max-width: 1024px) 92vw, 560px" className="object-cover rounded-2xl border-4 border-foreground" placeholder="blur" />
        )}
        {ready && !playing && <div className="h3d-invite" aria-hidden="true"><span>{invite}</span></div>}
      </div>

      {/* Where the show is, and a way to jump: each label goes straight to that scene. */}
      {!failed && (
        <div ref={trackRef} className="h3d-track mt-4 flex gap-2 sm:gap-3" role="group" aria-label="Choose a 3D scene">
          {ORDER.map((k, i) => (
            <button
              key={k}
              type="button"
              onClick={() => jumpRef.current(i)}
              aria-pressed={i === idx}
              disabled={!ready}
              className="h3d-seg group"
            >
              <i aria-hidden="true" data-state={i === idx ? 'on' : i < idx ? 'done' : 'next'} />
              <span>{LABELS[k]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
