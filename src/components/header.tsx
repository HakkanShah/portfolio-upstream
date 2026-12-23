'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { NAV_LINKS, SOCIAL_LINKS } from '@/lib/data';
import { Award, Briefcase, FolderKanban, Github, GraduationCap, Home, Sparkles, User, type LucideIcon } from 'lucide-react';
import { useScrollSpy } from '@/hooks/use-scroll-spy';
import { cn } from '@/lib/utils';
import { scrollToSection } from '@/lib/scroll-to-section';
import { ThemeToggle } from './theme-toggle';
import AnimatedHamburgerIcon from './animated-hamburger-icon';
import AnimatedTitle from './animated-title';

// Hoisted so their identity is stable — passing fresh array/object literals would
// make useScrollSpy tear down and rebuild its IntersectionObserver on every render.
const SECTION_IDS = NAV_LINKS.map(link => link.href);
const SPY_OPTIONS: IntersectionObserverInit = { rootMargin: '-50% 0px -50% 0px' };

// One icon per section for the phone menu's tiles.
const NAV_ICONS: Record<string, LucideIcon> = {
  '#home': Home, '#about': User, '#experience': Briefcase, '#projects': FolderKanban,
  '#github': Github, '#skills': Sparkles, '#education': GraduationCap, '#certifications': Award,
};
const TILE = { open: { opacity: 1, y: 0, scale: 1 }, closed: { opacity: 0, y: -8, scale: 0.96 } };

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const activeId = useScrollSpy(SECTION_IDS, SPY_OPTIONS);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setIsScrolled(window.scrollY > 10);
        ticking = false;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    setIsScrolled(window.scrollY > 10); // Check on mount
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMenu = () => setIsOpen((o) => !o);
  const close = () => setIsOpen(false);
  // Going to a section from the phone menu: close it first, so the page is
  // unlocked before it scrolls (a scroll that starts while the body is
  // locked stalls partway).
  const go = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setIsOpen(false);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scrollToSection(href.slice(1));
      history.replaceState(null, '', href);
    }));
  };

  // While the phone menu is open: the page behind doesn't scroll, Esc closes
  // it, and growing past the phone layout closes it too.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    const mq = matchMedia('(min-width: 1024px)');
    const onWide = () => { if (mq.matches) setIsOpen(false); };
    addEventListener('keydown', onKey); mq.addEventListener('change', onWide);
    return () => { document.body.style.overflow = prev; removeEventListener('keydown', onKey); mq.removeEventListener('change', onWide); };
  }, [isOpen]);

  return (
    <header
      className={cn(
        'sticky top-0 w-full transition-all duration-300 border-b-4 border-foreground',
        // Above the chat launcher (z-50) while the phone menu is open.
        isOpen ? 'z-[60] bg-background' : 'z-50',
        !isOpen && (isScrolled ? 'bg-background/80 backdrop-blur-sm' : 'bg-transparent')
      )}
    >
      <div className="section-container flex h-20 items-center justify-between">
        <Link href="/" className="block">
          <AnimatedTitle />
        </Link>

        {/* The full menu needs ~1000px; below that (tablets) it overflowed the
            screen, so tablets get the hamburger menu like phones. */}
        <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1">
          {NAV_LINKS.map(link => (
            <Link key={link.href} href={link.href} passHref>
              <Button
                variant="ghost"
                className={cn(
                  'font-headline text-base xl:text-lg tracking-wide px-2.5 xl:px-4 transition-colors hover:text-primary',
                  activeId === link.href.substring(1)
                    ? 'text-primary'
                    : 'text-foreground/80'
                )}
              >
                {link.name}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3 xl:gap-4">
          <Link href="#contact">
            <Button variant="default" className="font-bold border-2 border-foreground shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-x-[4px] active:translate-y-[4px] active:shadow-none dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] dark:hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]">
              Contact Me
            </Button>
          </Link>
          <ThemeToggle />
        </div>

        <div className="lg:hidden flex items-center gap-2">
          <ThemeToggle />
          <Button onClick={toggleMenu} variant="ghost" size="icon" className="text-foreground hover:bg-transparent hover:text-foreground active:bg-muted" aria-label={isOpen ? 'Close menu' : 'Open menu'} aria-expanded={isOpen} aria-controls="phone-menu">
            <AnimatedHamburgerIcon isOpen={isOpen} />
          </Button>
        </div>
      </div>

      {/* Phone and tablet menu: a comic panel of section tiles under the
          header, over a dimmed page. Positioned absolutely (not fixed) so the
          header's backdrop blur can't throw it off. */}
      <AnimatePresence>
        {isOpen && (
          <div className="lg:hidden absolute inset-x-0 top-full">
            <motion.button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              onClick={close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-0 top-0 h-[100svh] bg-black/45 backdrop-blur-[2px] cursor-default"
            />
            <motion.nav
              id="phone-menu"
              aria-label="Sections"
              initial="closed"
              animate="open"
              exit="closed"
              variants={{
                open: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut', staggerChildren: 0.025, delayChildren: 0.05 } },
                closed: { opacity: 0, y: -12, transition: { duration: 0.16, ease: 'easeIn' } },
              }}
              className="relative mx-3 mt-3 max-h-[calc(100svh-7rem)] overflow-y-auto rounded-2xl border-4 border-foreground bg-background p-3 shadow-[6px_6px_0_hsl(var(--primary))]"
            >
              <ul className="grid grid-cols-2 gap-2.5">
                {NAV_LINKS.map((link, i) => {
                  const Icon = NAV_ICONS[link.href] ?? Home;
                  const active = activeId === link.href.substring(1);
                  return (
                    <motion.li key={link.href} variants={TILE}>
                      <Link
                        href={link.href}
                        onClick={(e) => go(e, link.href)}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex h-full flex-col gap-2 rounded-xl border-2 border-foreground px-3 py-2.5 shadow-[3px_3px_0_hsl(var(--foreground))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_hsl(var(--foreground))]',
                          active ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground hover:bg-muted'
                        )}
                      >
                        <span className="flex items-center justify-between">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                          <span className={cn('text-[11px] font-semibold tabular-nums', active ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                            {String(i + 1).padStart(2, '0')}
                          </span>
                        </span>
                        <span className="font-headline text-lg leading-none tracking-wide">{link.name}</span>
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>

              <motion.div variants={TILE} className="mt-3 flex items-stretch gap-2">
                <Link
                  href="#contact"
                  onClick={(e) => go(e, '#contact')}
                  className="flex flex-1 items-center justify-center whitespace-nowrap rounded-xl border-2 border-foreground bg-primary px-3 py-3 font-headline text-lg min-[400px]:text-xl tracking-wider text-primary-foreground shadow-[3px_3px_0_hsl(var(--foreground))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_hsl(var(--foreground))]"
                >
                  Contact Me
                </Link>
                {SOCIAL_LINKS.map(({ name, url, icon: Icon }) => (
                  <a
                    key={name}
                    href={url}
                    target={url.startsWith('mailto:') ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    aria-label={name === 'Gmail' ? 'Email' : name}
                    className="grid w-11 min-[400px]:w-12 shrink-0 place-items-center rounded-xl border-2 border-foreground bg-background text-foreground shadow-[3px_3px_0_hsl(var(--foreground))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_hsl(var(--foreground))]"
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </a>
                ))}
              </motion.div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
