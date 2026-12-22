import Image from 'next/image';
import { GraduationCap, MapPin } from 'lucide-react';
import photo from '@/assets/hakkan-shah.jpg';
import AnimatedDiv from './animated-div';

/**
 * A short About: the photo as a comic sticker, three sentences and a row of
 * facts. The full bio (ABOUT_ME in lib/data) still feeds search engines and
 * the assistant; this is only what a visitor reads here.
 */
const FACTS = [
  { icon: MapPin, text: 'Kolkata, India' },
  { icon: GraduationCap, text: "B.Tech CSE '26" },
];

const AboutSection = () => (
  <section id="about" className="section-padding bg-accent/10 dark:bg-accent/5 border-y-4 border-foreground relative overflow-hidden">
    <div className="section-container relative z-10">
      <AnimatedDiv
        variant="scale"
        className="relative max-w-3xl mx-auto bg-background rounded-2xl border-4 border-foreground shadow-[6px_6px_0_hsl(var(--primary))] p-6 pt-9 sm:p-8 sm:pt-10"
      >
        <div className="absolute -top-5 -left-3 sm:-left-5 bg-primary text-primary-foreground px-3 sm:px-4 py-1 rounded-lg border-2 border-foreground -rotate-6">
          <h2 className="font-headline text-2xl sm:text-3xl tracking-wider">About Me</h2>
        </div>

        {/* Phone: small photo beside the greeting, text below. Wider: photo on
            the left, everything else beside it. */}
        <div className="grid grid-cols-[auto_1fr] items-center sm:items-start gap-x-5 sm:gap-x-8 gap-y-4">
          <div className="sm:row-span-2 w-20 sm:w-40 aspect-square rotate-[-3deg] rounded-2xl border-4 border-foreground overflow-hidden bg-muted shadow-[4px_4px_0_hsl(var(--foreground))]">
            <Image src={photo} alt="Hakkan Shah" sizes="(max-width: 640px) 80px, 160px" placeholder="blur" className="w-full h-full object-cover" />
          </div>

          <p className="font-headline text-3xl sm:text-4xl tracking-wide text-foreground leading-none sm:pt-2">
            Hi, I&apos;m Hakkan.
          </p>

          <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:-mt-1">
            <p className="text-base sm:text-lg text-foreground/85 leading-relaxed">
              I&apos;m a Fullstack AI Engineer at Persist. I got the job by winning their Startupathon against{' '}
              <b className="text-foreground">250+ builders</b>, and turned down two campus placements to take it.
              Now I build AI agents and everything around them, from the backend to the last pixel.{' '}
              <b className="text-foreground">OHMSchool</b>, the learning platform I built there, is live with paying users.
            </p>

            <ul className="mt-4 flex flex-wrap gap-2 text-sm font-medium">
              {FACTS.map(({ icon: Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-1.5 rounded-full border-2 border-foreground/20 px-3 py-1 text-foreground/80">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {text}
                </li>
              ))}
              <li className="inline-flex items-center gap-1.5 rounded-full border-2 border-green-500/40 px-3 py-1 text-foreground/80">
                <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden="true" />
                Open to collaborations
              </li>
            </ul>
          </div>
        </div>
      </AnimatedDiv>
    </div>
  </section>
);

export default AboutSection;
