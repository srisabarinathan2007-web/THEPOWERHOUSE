import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowDownRight, Film } from 'lucide-react';
import { CameraScene } from './CameraScene';
import { AnimatedLetters } from './ScrollRevealLine';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  onExploreWork: () => void;
  onBookProject: () => void;
}

export function Hero({ onExploreWork, onBookProject }: HeroProps) {
  const [showIntro, setShowIntro] = useState(true);
  const heroSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setShowIntro(false);
      return;
    }
    const timer = window.setTimeout(() => setShowIntro(false), 2100);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = heroSectionRef.current;
    if (mq.matches || !root || showIntro) return;

    const ctx = gsap.context(() => {
      const letters = root.querySelectorAll<HTMLElement>('[data-hero-letters] [data-letter]');
      if (letters.length > 0) {
        gsap.fromTo(
          letters,
          { yPercent: 100, opacity: 0, rotateX: -40 },
          {
            yPercent: 0,
            opacity: 1,
            rotateX: 0,
            duration: 0.6,
            stagger: 0.024,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );
      }

      // Per-line scroll parallax as user scrolls down from Hero
      const lines = gsap.utils.toArray<HTMLElement>('[data-hero-scroll-line]', root);
      lines.forEach((line, idx) => {
        gsap.to(line, {
          y: -18 - idx * 8,
          x: idx % 2 === 0 ? -12 : 12,
          opacity: 0.35,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      });
    }, root);

    return () => ctx.revert();
  }, [showIntro]);

  return (
    <section
      id="home"
      ref={heroSectionRef}
      className="relative min-h-screen pt-16 bg-[#080808] overflow-hidden flex items-center"
    >
      {/* Cinematic Opening Reveal Overlay */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } }}
            className="fixed inset-0 z-50 bg-[#080808] flex flex-col items-center justify-center px-6"
          >
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="w-72 sm:w-[420px] h-[2px] bg-gradient-to-r from-transparent via-[#FF6A00] to-transparent mb-8"
            />
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="text-center space-y-3"
            >
              <p className="font-mono-tabular text-xs tracking-[0.3em] uppercase text-[#FF9D42]">
                BEYOND THE FRAME · INTO THE EXPERIENCE
              </p>
              <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-[0.14em] uppercase text-white">
                THE POWER HOUSE
              </h2>
              <p className="text-xs sm:text-sm tracking-[0.26em] uppercase text-[#888888]">
                WE CREATE. WE CAPTURE. WE INSPIRE.
              </p>
            </motion.div>
            <button
              type="button"
              onClick={() => setShowIntro(false)}
              className="mt-10 text-xs uppercase tracking-[0.2em] text-[#888888] hover:text-[#FF6A00] transition-colors cursor-pointer"
            >
              Enter Studio
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ambient radial cinema key glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_45%,rgba(255,106,0,0.16),transparent_58%)]"
      />

      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16 grid lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Column: Brand Narrative & CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 space-y-6 order-2 lg:order-1"
        >
          <p
            data-hero-scroll-line=""
            className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
          >
            BEYOND THE FRAME · INTO THE EXPERIENCE
          </p>

          <h1
            data-hero-letters=""
            className="font-display text-4xl sm:text-6xl xl:text-7xl font-bold uppercase tracking-tight leading-[0.98] text-white"
            style={{ textWrap: 'balance' }}
          >
            <span data-hero-scroll-line="" className="block overflow-hidden">
              <AnimatedLetters text="WE CREATE." />
            </span>
            <span data-hero-scroll-line="" className="block overflow-hidden">
              <AnimatedLetters text="WE CAPTURE." />
            </span>
            <span data-hero-scroll-line="" className="block overflow-hidden text-[#FF6A00]">
              <AnimatedLetters text="WE INSPIRE." />
            </span>
          </h1>

          <p
            data-hero-scroll-line=""
            className="text-base sm:text-lg text-[#B4B4B4] max-w-xl leading-relaxed"
          >
            Transforming ordinary moments into extraordinary visual experiences.
          </p>

          <div data-hero-scroll-line="" className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onExploreWork}
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#111111] border border-white/20 hover:border-[#FF6A00] text-white text-xs font-bold tracking-[0.14em] uppercase rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="w-4 h-4 text-[#FF6A00]" />
              <span>EXPLORE OUR WORK</span>
            </button>
            <button
              type="button"
              onClick={onBookProject}
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold tracking-[0.14em] uppercase rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>BOOK YOUR PROJECT</span>
              <ArrowDownRight className="w-4 h-4" />
            </button>
          </div>

          <div
            data-hero-scroll-line=""
            className="pt-6 border-t border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#888888]"
          >
            <span>Cinema Production</span>
            <span aria-hidden="true">·</span>
            <span>Commercial Films</span>
            <span aria-hidden="true">·</span>
            <span>Event &amp; Wedding Coverage</span>
            <span aria-hidden="true">·</span>
            <span>Post-Production &amp; Motion</span>
          </div>
        </motion.div>

        {/* Right Column: Interactive 3D Cinema Camera Viewport */}
        <div className="lg:col-span-6 h-[400px] sm:h-[500px] lg:h-[620px] w-full order-1 lg:order-2 relative">
          <CameraScene />
          <p className="pointer-events-none text-center text-[11px] tracking-[0.18em] uppercase text-[#888888] mt-1">
            Interactive 3D Cinema &amp; Gear Rig · Move Pointer or Scroll
          </p>
        </div>
      </div>
    </section>
  );
}
