'use client';

import { useTheme } from 'next-themes';
import { GitHubCalendar } from 'react-github-calendar';
import AnimatedDiv from './animated-div';
import { motion } from 'framer-motion';
import { Github } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';

import { GITHUB_STATS } from '@/lib/data';

const GITHUB_USERNAME = GITHUB_STATS.username;
const ACHIEVEMENTS = GITHUB_STATS.achievements;

/** The numbers, as one quiet line of text under the heading. */
const STATS: { value: string; label: string; title?: string }[] = [
    { value: GITHUB_STATS.contributions.total.toLocaleString('en-US'), label: 'contributions', title: `Since ${GITHUB_STATS.contributions.since}` },
    { value: `${GITHUB_STATS.longestStreak.days}-day`, label: 'longest streak', title: GITHUB_STATS.longestStreak.period },
    { value: String(GITHUB_STATS.publicRepos), label: 'public repos' },
    { value: String(GITHUB_STATS.totalPRs), label: 'PRs merged' },
];

const GitHubActivitySection = () => {
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const calendarScrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => setMounted(true), []);

    // Scroll to show recent contributions on mobile
    useEffect(() => {
        if (mounted && calendarScrollRef.current) {
            // Small delay to ensure calendar is rendered
            setTimeout(() => {
                if (calendarScrollRef.current) {
                    calendarScrollRef.current.scrollLeft = calendarScrollRef.current.scrollWidth;
                }
            }, 500);
        }
    }, [mounted]);

    const calendarTheme = {
        light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
        dark: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
    };

    if (!mounted) {
        return null;
    }

    return (
        <section id="github" className="section-padding bg-muted/30 dark:bg-muted/10 border-y-4 border-foreground overflow-hidden">
            <div className="section-container">
                <AnimatedDiv className="text-center mb-12" variant="scale">
                    <h2 className="font-headline text-4xl sm:text-5xl md:text-6xl font-bold text-primary tracking-wider">
                        GitHub Activity
                    </h2>
                    <p className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-muted-foreground px-4">
                        My coding journey visualized — consistency is key! 🚀
                    </p>
                </AnimatedDiv>

                {/* Achievements */}
                <AnimatedDiv delay={150} className="max-w-xl mx-auto bg-background p-4 sm:p-6 rounded-xl border-2 border-foreground shadow-lg">
                    <h3 className="font-headline text-xl sm:text-2xl font-bold text-foreground mb-4 text-center">
                        Achievements
                    </h3>
                    <ul className="flex flex-wrap gap-4 justify-center">
                        {ACHIEVEMENTS.map((achievement) => (
                            <li key={achievement.name} className="relative group">
                                <Image
                                    src={achievement.img}
                                    alt={achievement.name}
                                    width={64}
                                    height={64}
                                    unoptimized
                                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-foreground/20 shadow-md transition-transform hover:scale-110 hover:rotate-6"
                                />
                                {achievement.badge && (
                                    <span className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground text-[10px] sm:text-xs font-bold px-1.5 py-0.5 rounded-full border-2 border-background shadow-md">
                                        {achievement.badge}
                                    </span>
                                )}
                                <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-foreground text-background text-xs px-2 py-1 rounded whitespace-nowrap z-10">
                                    {achievement.name}
                                </span>
                            </li>
                        ))}
                    </ul>
                </AnimatedDiv>

                {/* The numbers: small text between the badges and the graph. */}
                <AnimatedDiv delay={200} className="mt-8 mb-6 flex flex-col items-center gap-1.5 text-center px-2">
                    <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-3 text-sm text-muted-foreground">
                        {STATS.map((s, i) => (
                            <li key={s.label} title={s.title} className="flex items-center justify-center gap-3">
                                {i > 0 && <span aria-hidden="true" className="hidden sm:inline text-foreground/25">·</span>}
                                <span><b className="font-semibold text-foreground">{s.value}</b> {s.label}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-muted-foreground/80">
                        Contributions since {GITHUB_STATS.contributions.since} · longest streak {GITHUB_STATS.longestStreak.period}
                    </p>
                </AnimatedDiv>

                {/* Contribution Calendar */}
                <AnimatedDiv delay={400}>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                        className="bg-background rounded-xl border-2 border-foreground shadow-lg overflow-hidden"
                    >
                        {/* Sticky Header - Outside scroll area */}
                        <div className="flex items-center gap-3 p-4 sm:p-6 md:px-8 md:pt-8 md:pb-4 bg-background sticky top-0 z-10">
                            <Github className="w-6 h-6 text-primary" />
                            <h3 className="font-headline text-xl sm:text-2xl font-bold text-foreground">
                                Contribution Graph
                            </h3>
                        </div>

                        {/* Scrollable Calendar Area */}
                        <div
                            ref={calendarScrollRef}
                            className="overflow-x-auto px-4 sm:px-6 md:px-8 pb-4"
                        >
                            <div className="flex justify-center min-w-[750px] md:min-w-0">
                                <GitHubCalendar
                                    username={GITHUB_USERNAME}
                                    colorScheme={resolvedTheme === 'dark' ? 'dark' : 'light'}
                                    theme={calendarTheme}
                                    fontSize={12}
                                    blockSize={12}
                                    blockMargin={4}
                                    blockRadius={2}
                                    labels={{
                                        totalCount: '{{count}} contributions in the last year',
                                    }}
                                />
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="flex items-center justify-center gap-2 px-4 pb-4 sm:px-6 sm:pb-6 md:px-8 md:pb-8 text-xs text-muted-foreground">
                            <span>Less</span>
                            <div className="flex gap-1">
                                {(resolvedTheme === 'dark' ? calendarTheme.dark : calendarTheme.light).map((color, i) => (
                                    <div
                                        key={i}
                                        className="w-3 h-3 rounded-sm"
                                        style={{ backgroundColor: color }}
                                    />
                                ))}
                            </div>
                            <span>More</span>
                        </div>
                    </motion.div>
                </AnimatedDiv>

                {/* View Profile Button */}
                <AnimatedDiv delay={600} className="mt-8 text-center">
                    <motion.a
                        href={`https://github.com/${GITHUB_USERNAME}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-foreground text-background font-headline text-lg tracking-wider rounded-lg border-2 border-foreground hover:bg-primary hover:text-primary-foreground transition-colors shadow-md hover:shadow-xl"
                    >
                        <Github className="w-5 h-5" />
                        View Full Profile
                    </motion.a>
                </AnimatedDiv>
            </div>
        </section>
    );
};

export default GitHubActivitySection;
