'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { SOCIAL_LINKS } from '@/lib/data';
import AnimatedDiv from './animated-div';
import HeroStage from './hero-3d/hero-stage';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { SiMongodb, SiReact, SiNodedotjs, SiNextdotjs, SiTypescript, SiOpenai, SiPython } from 'react-icons/si';
import { motion, useMotionValue, AnimatePresence } from 'framer-motion';
import { Fragment, useState, useEffect, useRef } from 'react';
import { track } from '@/lib/analytics/track';

const ResumePreviewModal = dynamic(() => import('./resume-preview-modal'), {
  ssr: false
});

const MagneticButton = ({ children, strength = 0.5 }: { children: React.ReactNode; strength?: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current || window.innerWidth < 768) return;

    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    x.set((e.clientX - centerX) * strength);
    y.set((e.clientY - centerY) * strength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x, y }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      {children}
    </motion.div>
  );
};

const HeroSection = () => {
  const [isResumeOpen, setIsResumeOpen] = useState(false);

  // Cycling subtitle effect - smooth phrase switching
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  // The first phrase is server-rendered fully visible; every phrase after it
  // (including phrase 0 again, after a full cycle) types in.
  const [hasCycled, setHasCycled] = useState(false);
  useEffect(() => {
    if (currentPhraseIndex !== 0) setHasCycled(true);
  }, [currentPhraseIndex]);
  const phraseData = [
    {
      text: "Full Stack AI Engineer",
      icons: [
        { Icon: SiOpenai, color: "#10A37F" },
        { Icon: SiPython, color: "#3776AB" },
        { Icon: SiNextdotjs },
        { Icon: SiTypescript, color: "#3178C6" },
      ]
    },
    {
      text: "Agents × Interfaces",
      icons: [
        { Icon: SiReact, color: "#61DAFB" },
        { Icon: SiNodedotjs, color: "#339933" },
        { Icon: SiMongodb, color: "#47A248" },
      ]
    }
  ];

  useEffect(() => {
    // Wait for initial slide animation, then start cycling
    const initialDelay = setTimeout(() => {
      // Change to next phrase immediately
      setCurrentPhraseIndex(1);

      // Then continue cycling every 3 seconds
      const interval = setInterval(() => {
        setCurrentPhraseIndex(prev => (prev + 1) % phraseData.length);
      }, 3000);

      return () => clearInterval(interval);
    }, 2000); // Start cycling after initial reveal

    return () => clearTimeout(initialDelay);
  }, [phraseData.length]);

  return (
    <section id="home" className="pt-6 pb-12 md:pt-8 md:pb-16 lg:pt-6 lg:pb-14 border-b-4 border-foreground overflow-hidden relative">
      <div className="section-container grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-8 lg:gap-12 items-center">
        <div className="text-center lg:text-left flex flex-col">
          <h1 className="font-headline text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-wider text-primary drop-shadow-[2px_2px_0_hsl(var(--foreground))] flex flex-wrap justify-center lg:justify-start gap-x-[0.2em] gap-y-2 [perspective:600px]">
            {/* The letter flip-in and hover are CSS (.hero-letter in
                globals.css), so the name shows up before React loads. */}
            {"Hakkan Shah".split(" ").map((word, i, words) => (
              // The space is for crawlers and screen readers: each letter is
              // its own span, so without it the heading's text reads
              // "HakkanShah". Between flex items it takes no room on screen.
              <Fragment key={i}>
              {i > 0 && ' '}
              <div className="flex whitespace-nowrap">
                {word.split("").map((char, j) => (
                  <span
                    key={j}
                    className="hero-letter"
                    style={{ '--i': words.slice(0, i).join('').length + j } as React.CSSProperties}
                  >
                    {char}
                  </span>
                ))}
              </div>
              </Fragment>
            ))}
          </h1>

          {/* Cycling Subtitle with Tech Icons */}
          <div className="mt-4 flex items-center justify-center lg:justify-start h-[40px] sm:h-[48px] md:h-[56px]">
            <div className="overflow-hidden whitespace-nowrap relative">
              {/* The type-on entrance is CSS (.subtitle-in in globals.css), so
                  it runs on the compositor instead of JS setting a clip-path
                  every frame. framer-motion only handles the short exit. The
                  first phrase ("Full Stack AI Engineer") is in the server HTML
                  fully visible, for slow phones and for search engines. */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={currentPhraseIndex}
                  exit={{ opacity: 0, y: -20, transition: { duration: 0.3, ease: 'easeIn' } }}
                  className={`flex items-center gap-2 sm:gap-3 ${hasCycled ? 'subtitle-in' : ''}`}
                >
                  <p className="font-headline text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold tracking-wider text-accent">
                    {phraseData[currentPhraseIndex].text}
                  </p>
                  {/* Arrow and icons: display:none on phones, where their animations then do not run */}
                  <div className="hidden sm:flex items-center gap-1.5 sm:gap-2">
                    <div className={`text-primary ${hasCycled ? 'subtitle-pop' : ''}`} style={{ '--pop-delay': '400ms' } as React.CSSProperties}>
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                    {phraseData[currentPhraseIndex].icons.map((icon, idx) => (
                      <div
                        key={idx}
                        className={hasCycled ? 'subtitle-pop' : ''}
                        style={{ '--pop-delay': `${500 + idx * 100}ms` } as React.CSSProperties}
                      >
                        <icon.Icon
                          className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7"
                          style={{ color: icon.color }}
                        />
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
            <div aria-hidden="true" className="caret-blink w-2 h-6 sm:h-8 md:h-10 bg-primary ml-1" />
          </div>

          <p className="mt-2 lg:mt-5 max-w-md mx-auto lg:mx-0 text-[15px] leading-snug sm:text-lg text-muted-foreground">
            I build AI products end to end: agents, the interfaces around them, and the 3D on the web.
          </p>

          <AnimatedDiv delay={400} className="mt-5 lg:mt-8 flex flex-row flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6">
            <MagneticButton>
              <Button
                onClick={() => {
                  track({ type: 'resume', via: 'hero', kind: 'preview' });
                  setIsResumeOpen(true);
                }}
                className="font-headline text-lg sm:text-xl tracking-wider border-2 border-foreground shadow-md hover:shadow-xl transition-all"
              >
                <Download className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                My Resume
              </Button>
            </MagneticButton>

            <ResumePreviewModal
              isOpen={isResumeOpen}
              onClose={() => setIsResumeOpen(false)}
              resumeUrl="/Hakkan_Parbej_Shah_Resume.pdf"
            />

            <div className="flex items-center gap-3 sm:gap-4">
              {SOCIAL_LINKS.map((social, index) => (
                <AnimatedDiv key={social.name} delay={500 + index * 100} variant="scale">
                  {/* One link styled as a button. It was a <button> inside an
                      <a>, which is invalid HTML and left the link unnamed. */}
                  <MagneticButton strength={0.3}>
                    <Button
                      asChild
                      variant="outline"
                      size="icon"
                      className="border-2 border-foreground hover:bg-primary/10 transition-all hover:scale-110"
                    >
                      <Link
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.url.startsWith('mailto:') ? 'Email Hakkan' : `Hakkan on ${social.name}`}
                      >
                        <social.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                      </Link>
                    </Button>
                  </MagneticButton>
                </AnimatedDiv>
              ))}
            </div>
          </AnimatedDiv>

        </div>

        {/* Four interactive 3D scenes that play in turn: the name in red dust,
            a galaxy of projects, a Rubik's cube of skills and a desk whose
            monitor is a working terminal. */}
        <HeroStage onResume={() => setIsResumeOpen(true)} />
      </div>
    </section>
  );
};

export default HeroSection;
