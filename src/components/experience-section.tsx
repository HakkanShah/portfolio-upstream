'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { EXPERIENCE } from '@/lib/data';
import AnimatedDiv from './animated-div';
import { Briefcase, Sparkles, ShieldCheck, ExternalLink, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const ExperienceSection = () => {
  const [selectedOfferLetter, setSelectedOfferLetter] = useState<{ url: string; title: string } | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<typeof EXPERIENCE[0] | null>(null);
  const [isRealityMode, setIsRealityMode] = useState(false);
  // The selected role; the current one (first in data.ts) is shown first.
  const [active, setActive] = useState(0);

  return (
    <section id="experience" className="section-padding relative overflow-hidden border-b-4 border-foreground">
      {/* Background decoration */}
      <div className="absolute top-1/3 left-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl -z-10" />
      <div className="absolute bottom-1/3 right-0 w-72 h-72 bg-accent/5 rounded-full blur-3xl -z-10" />

      <div className="section-container">
        <AnimatedDiv className="text-center mb-12 sm:mb-16" variant="scale">
          <h2 className="font-headline text-4xl sm:text-5xl md:text-6xl font-bold text-primary tracking-wider mb-6">
            Experience
          </h2>

          {/* Resume vs Reality Toggle */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <span className={`text-sm font-bold transition-colors ${!isRealityMode ? 'text-primary' : 'text-muted-foreground'}`}>
              For Resume
            </span>
            <button
              role="switch"
              aria-checked={isRealityMode}
              aria-label="Show what each role was like in reality"
              onClick={() => setIsRealityMode(!isRealityMode)}
              className={`relative w-16 h-8 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background ${isRealityMode ? 'bg-rose-600' : 'bg-primary'
                }`}
            >
              <motion.div
                className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                animate={{ x: isRealityMode ? 32 : 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            </button>
            <span className={`text-sm font-bold transition-colors ${isRealityMode ? 'text-rose-500 glitch-text' : 'text-muted-foreground'}`}>
              In Reality
            </span>
          </div>

          <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
            {isRealityMode ? (
              <span className="text-rose-500 font-mono font-medium">Behind the scenes: The unfiltered developer experience.</span>
            ) : (
              "From intern to building products at a venture studio. Tap a company to see what I built there."
            )}
          </p>
        </AnimatedDiv>

        {/* Career path: current role first. Each stop selects its panel below. */}
        <AnimatedDiv variant="fade">
          <div
            role="tablist"
            aria-label="Roles"
            className="relative grid grid-cols-3 max-w-3xl mx-auto mb-8 sm:mb-10"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
              event.preventDefault();
              const next = (active + (event.key === 'ArrowRight' ? 1 : -1) + EXPERIENCE.length) % EXPERIENCE.length;
              setActive(next);
              document.getElementById(`role-tab-${next}`)?.focus();
            }}
          >
            <div
              aria-hidden="true"
              className={`absolute left-[16.66%] right-[16.66%] top-[24px] sm:top-[30px] h-1 rounded-full bg-gradient-to-r ${isRealityMode ? 'from-rose-500' : 'from-primary'} to-foreground/20`}
            />
            {EXPERIENCE.map((exp, index) => {
              const selected = index === active;
              return (
                <button
                  key={exp.company}
                  id={`role-tab-${index}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`role-panel-${index}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(index)}
                  className="relative flex flex-col items-center gap-1.5 text-center px-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className={`relative z-10 block h-12 w-12 sm:h-[60px] sm:w-[60px] overflow-hidden rounded-full border-[3px] bg-white transition-shadow ${
                      selected
                        ? isRealityMode
                          ? 'border-rose-500 shadow-[0_0_0_5px_rgba(244,63,94,0.25)]'
                          : 'border-primary shadow-[0_0_0_5px_hsl(var(--primary)/0.25)]'
                        : 'border-foreground/30'
                    }`}
                  >
                    {exp.logo ? (
                      <Image src={exp.logo} alt="" fill sizes="60px" className="object-cover" />
                    ) : (
                      <Briefcase className="m-auto mt-3 h-6 w-6 text-black" />
                    )}
                  </span>
                  <span className={`text-[13px] sm:text-sm font-bold leading-tight ${selected ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {exp.companyName ?? exp.company}
                  </span>
                  <span className="text-[11px] sm:text-xs text-muted-foreground">{exp.dates ?? exp.period}</span>
                  {exp.period === 'Present' && (
                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Now
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </AnimatedDiv>

        {/* One panel per role. All are in the HTML (so search engines read
            every role); only the selected one is shown. */}
        <AnimatedDiv variant="slide" className="max-w-6xl mx-auto">
          {EXPERIENCE.map((exp, index) => {
            const wins = (isRealityMode ? exp.details.realityAchievements : exp.details.achievements).slice(0, 3);
            const built = exp.built ?? [];
            return (
              <div
                key={exp.company}
                id={`role-panel-${index}`}
                role="tabpanel"
                aria-labelledby={`role-tab-${index}`}
                hidden={index !== active}
                // `grid` would override the hidden attribute, so the class switches too.
                className={`${index === active ? 'grid' : 'hidden'} gap-6 lg:gap-7 lg:grid-cols-[1.05fr_1fr] rounded-2xl border-2 border-foreground bg-card p-4 sm:p-7 transition-shadow ${
                  isRealityMode ? 'shadow-[6px_6px_0_0_rgb(244,63,94)]' : 'shadow-[6px_6px_0_0_hsl(var(--primary))]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    {[exp.kind, exp.dates ?? exp.period].filter(Boolean).join(' · ')}
                  </p>
                  <h3 className={`mt-1.5 font-headline text-3xl sm:text-4xl lg:text-[44px] leading-none tracking-wide ${isRealityMode ? 'text-rose-500' : 'text-primary'}`}>
                    {exp.role}
                  </h3>
                  <div className="mt-3 flex items-center gap-2.5 text-sm text-muted-foreground">
                    {exp.logo && (
                      <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md bg-white">
                        <Image src={exp.logo} alt="" fill sizes="28px" className="object-cover" />
                      </span>
                    )}
                    {exp.website ? (
                      <a
                        href={exp.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-foreground border-b-2 border-foreground/30 hover:border-primary"
                      >
                        {exp.companyName ?? exp.company} ↗
                      </a>
                    ) : (
                      <span className="font-bold text-foreground">{exp.companyName ?? exp.company}</span>
                    )}
                    {exp.website && <span className="hidden sm:inline">· {new URL(exp.website).hostname.replace(/^www\./, '')}</span>}
                  </div>

                  <p
                    className={`mt-4 leading-relaxed ${
                      isRealityMode ? 'italic text-rose-700 dark:text-rose-200 border-l-2 border-rose-500 pl-3' : 'text-foreground/85'
                    }`}
                  >
                    {isRealityMode ? exp.reality : exp.description}
                  </p>

                  {exp.stats?.length ? (
                    <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5">
                      {exp.stats.map((stat) => (
                        <div key={stat.label} className="rounded-lg border-2 border-foreground/20 bg-background px-2.5 py-2 sm:px-3">
                          <div className={`font-headline text-2xl sm:text-3xl leading-none ${isRealityMode ? 'text-rose-500' : 'text-yellow-600 dark:text-yellow-400'}`}>
                            {stat.value}
                          </div>
                          <div className="mt-1 text-[11px] sm:text-xs font-semibold leading-snug text-muted-foreground">{stat.label}</div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <ul className="mt-4 space-y-2">
                    {wins.map((win) => (
                      <li key={win} className="flex gap-2.5 text-sm sm:text-[15px] leading-relaxed">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isRealityMode ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isRealityMode ? '!' : '✓'}
                        </span>
                        <span>{win}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {exp.details.technologies.slice(0, 7).map((tech) => (
                      <span key={tech} className="rounded-full border border-foreground/15 bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground/80">
                        {tech}
                      </span>
                    ))}
                    {exp.details.technologies.length > 7 && (
                      <span className="rounded-full border border-foreground/15 bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground/60">
                        +{exp.details.technologies.length - 7}
                      </span>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <Button
                      size="sm"
                      onClick={() => setSelectedDetails(exp)}
                      className={`gap-2 border-2 border-foreground font-bold text-white shadow-[3px_3px_0_0_hsl(var(--foreground))] ${
                        isRealityMode ? 'bg-rose-500 hover:bg-rose-600' : 'bg-primary hover:bg-primary/90'
                      }`}
                    >
                      <Sparkles className="h-4 w-4" />
                      {isRealityMode ? 'What I Actually Did' : 'Full Details'}
                    </Button>
                    {exp.profileUrl && (
                      <a
                        href={exp.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="h-4 w-4" /> {exp.profileLabel ?? 'Profile'}
                      </a>
                    )}
                    {exp.offerLetter && (
                      <button
                        type="button"
                        onClick={() => setSelectedOfferLetter({ url: exp.offerLetter!, title: `${exp.companyName ?? exp.company} Offer Letter` })}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground hover:text-foreground"
                      >
                        <ShieldCheck className="h-4 w-4" /> {isRealityMode ? 'Proof I Actually Did It' : 'Offer Letter'}
                      </button>
                    )}
                  </div>
                </div>

                {built.length > 0 && (
                  <div className="min-w-0">
                    <p className="mb-2.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      {isRealityMode ? 'Built here (and survived)' : 'Built here'}
                    </p>
                    <div className={built.length > 1 ? 'grid grid-cols-2 gap-3' : ''}>
                      {built.map((item, itemIndex) => {
                        const external = /^https?:/.test(item.href);
                        return (
                          <a
                            key={item.title}
                            href={item.href}
                            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className={`group block overflow-hidden rounded-xl border-2 border-foreground bg-background transition-transform hover:-translate-y-0.5 ${
                              built.length > 1 && itemIndex === 0 ? 'col-span-2' : ''
                            }`}
                          >
                            <div className="flex items-center gap-1.5 border-b-2 border-foreground bg-muted px-2.5 py-1.5" aria-hidden="true">
                              <span className="h-2 w-2 rounded-full bg-[#ff5f56]" />
                              <span className="h-2 w-2 rounded-full bg-[#ffbd2e]" />
                              <span className="h-2 w-2 rounded-full bg-[#27c93f]" />
                              <span className="ml-2 truncate rounded bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                                {external ? new URL(item.href).hostname.replace(/^www\./, '') : `hakkan.is-a.dev${item.href}`}
                              </span>
                            </div>
                            <div className="relative aspect-video">
                              <Image
                                src={item.image}
                                alt={`${item.title} screenshot`}
                                fill
                                sizes={built.length > 1 && itemIndex > 0 ? '(max-width: 1024px) 50vw, 280px' : '(max-width: 1024px) 100vw, 560px'}
                                className="object-cover object-top"
                              />
                            </div>
                            <div className="flex items-baseline justify-between gap-2 px-3 py-2">
                              <span className="font-headline text-lg tracking-wide group-hover:text-primary">{item.title}</span>
                              <span className="text-right text-xs text-muted-foreground line-clamp-2">{item.note}</span>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </AnimatedDiv>
      </div>

      {/* Work Details Modal */}
      <Dialog open={!!selectedDetails} onOpenChange={() => setSelectedDetails(null)}>
        <DialogContent hideClose className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto bg-background/95 backdrop-blur-xl border-foreground/20">
          <div className="relative">
            <div className="flex items-center justify-between mb-6 sticky top-0 bg-background/95 backdrop-blur-xl pb-4 border-b border-foreground/10 z-10">
              <DialogHeader>
                <DialogTitle className="font-headline text-2xl text-primary">
                  {selectedDetails?.role}
                </DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedDetails?.companyName ?? selectedDetails?.company}
                </p>
              </DialogHeader>
              <Button variant="ghost" size="icon" onClick={() => setSelectedDetails(null)}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            {selectedDetails?.details && (
              <div className="space-y-6">
                {/* Overview */}
                <div>
                  <h3 className="font-headline text-lg font-bold text-primary mb-2 flex items-center gap-2">
                    <span className="w-1 h-6 bg-primary rounded-full" />
                    Project Overview
                  </h3>
                  <p className="text-foreground/80 leading-relaxed pl-3">
                    {selectedDetails.details.overview}
                  </p>
                </div>

                {/* Responsibilities */}
                <div>
                  <h3 className={`font-headline text-lg font-bold mb-3 flex items-center gap-2 ${isRealityMode ? 'text-rose-500' : 'text-primary'
                    }`}>
                    <span className={`w-1 h-6 rounded-full ${isRealityMode ? 'bg-rose-500' : 'bg-primary'
                      }`} />
                    {isRealityMode ? 'What I Actually Dealt With' : 'Key Responsibilities'}
                  </h3>
                  <ul className="space-y-2 pl-3">
                    {/* @ts-ignore - realityResponsibilities might not be in type definition yet */}
                    {(isRealityMode && selectedDetails.details.realityResponsibilities
                      ? selectedDetails.details.realityResponsibilities
                      : selectedDetails.details.responsibilities
                    ).map((item, idx) => (
                      <li key={idx} className={`flex items-start gap-3 ${isRealityMode ? 'text-foreground/90 font-mono text-sm' : 'text-foreground/80'
                        }`}>
                        <span className={`mt-1.5 text-xs ${isRealityMode ? 'text-rose-500' : 'text-primary'
                          }`}>▸</span>
                        <span className="flex-1">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Technologies */}
                <div>
                  <h3 className="font-headline text-lg font-bold text-primary mb-3 flex items-center gap-2">
                    <span className="w-1 h-6 bg-primary rounded-full" />
                    Technologies Used
                  </h3>
                  <div className="flex flex-wrap gap-2 pl-3">
                    {selectedDetails.details.technologies.map((tech, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded-full text-sm font-medium"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Achievements */}
                <div>
                  <h3 className={`font-headline text-lg font-bold mb-3 flex items-center gap-2 ${isRealityMode ? 'text-rose-500' : 'text-primary'
                    }`}>
                    <span className={`w-1 h-6 rounded-full ${isRealityMode ? 'bg-rose-500' : 'bg-primary'
                      }`} />
                    {isRealityMode ? 'What I Actually Achieved' : 'Key Achievements'}
                  </h3>
                  <ul className="space-y-2 pl-3">
                    {/* @ts-ignore - realityAchievements might not be in type definition yet */}
                    {(isRealityMode && selectedDetails.details.realityAchievements
                      ? selectedDetails.details.realityAchievements
                      : selectedDetails.details.achievements
                    ).map((item, idx) => (
                      <li key={idx} className={`flex items-start gap-3 ${isRealityMode ? 'text-foreground/90 font-mono text-sm' : 'text-foreground/80'
                        }`}>
                        <span className={`mt-1.5 ${isRealityMode ? 'text-rose-500' : 'text-primary'
                          }`}>✓</span>
                        <span className="flex-1">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Offer Letter Preview Modal */}
      <Dialog open={!!selectedOfferLetter} onOpenChange={() => setSelectedOfferLetter(null)}>
        <DialogContent hideClose className="max-w-5xl w-[95vw] h-[90vh] p-0 bg-background/95 backdrop-blur-xl border-foreground/20">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-4 border-b border-foreground/10">
              <DialogHeader>
                <DialogTitle className="font-headline text-xl">
                  {selectedOfferLetter?.title}
                </DialogTitle>
              </DialogHeader>
              <Button variant="ghost" size="icon" onClick={() => setSelectedOfferLetter(null)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
            <div className="flex-1 bg-muted/20 p-1 overflow-hidden">
              {selectedOfferLetter && (
                <iframe
                  src={`${selectedOfferLetter.url}#toolbar=0`}
                  className="w-full h-full rounded-md border border-foreground/10"
                  title="Offer Letter Preview"
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <style jsx global>{`
        .glitch-text {
          position: relative;
          animation: glitch 1s linear infinite;
        }
        @keyframes glitch {
          2%, 64% { transform: translate(2px,0) skew(0deg); }
          4%, 60% { transform: translate(-2px,0) skew(0deg); }
          62% { transform: translate(0,0) skew(5deg); }
        }
      `}</style>
    </section>
  );
};

export default ExperienceSection;
