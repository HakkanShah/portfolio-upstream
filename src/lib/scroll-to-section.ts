/**
 * Smooth-scroll so a section's top sits `offset` px below the top of the
 * window, and land there even if the page grows on the way. Sections below
 * the fold render lazily (content-visibility), so a long scroll aims at a
 * position that moves while it runs; once the scroll settles, this checks
 * and corrects, a few times at most.
 */
export function scrollToSection(id: string, offset = 96): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  const target = () => el.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: target(), behavior: 'smooth' });

  let tries = 0, last = -1, still = 0;
  const check = () => {
    const y = Math.round(window.scrollY);
    still = y === last ? still + 1 : 0;
    last = y;
    if (still < 2) { setTimeout(check, 120); return; }        // still moving
    const off = el.getBoundingClientRect().top - offset;
    if (Math.abs(off) > 8 && tries++ < 3) { still = 0; window.scrollTo({ top: target(), behavior: 'smooth' }); setTimeout(check, 120); }
  };
  setTimeout(check, 120);
  return true;
}
