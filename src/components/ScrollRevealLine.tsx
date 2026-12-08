import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface AnimatedLettersProps {
  text: string;
  className?: string;
}

/**
 * Splits a single line of text into individually animatable letter spans
 * while preserving word boundaries so wrapping never breaks mid-word.
 */
export function AnimatedLetters({ text, className = '' }: AnimatedLettersProps) {
  const words = text.split(' ');

  return (
    <span className={`inline-block ${className}`} aria-label={text}>
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap mr-[0.26em] last:mr-0">
          {Array.from(word).map((char, cIdx) => (
            <span
              key={`${wIdx}-${cIdx}`}
              data-letter=""
              aria-hidden="true"
              className="inline-block will-change-transform"
            >
              {char}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * Attaches GSAP ScrollTrigger line-by-line letter, text-line, image, and video
 * animations within a section container. Animates on every scroll entry/exit.
 */
export function useScrollLineAnimations(
  containerRef: React.RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = containerRef.current;
    if (mq.matches || !root) return;

    const ctx = gsap.context(() => {
      // 1. Animate each letter-split heading line on scroll
      const letterBlocks = gsap.utils.toArray<HTMLElement>('[data-anim-letters]', root);
      letterBlocks.forEach((block) => {
        const letters = block.querySelectorAll<HTMLElement>('[data-letter]');
        if (letters.length === 0) return;

        gsap.fromTo(
          letters,
          {
            yPercent: 95,
            opacity: 0,
            rotateX: -45,
          },
          {
            yPercent: 0,
            opacity: 1,
            rotateX: 0,
            duration: 0.55,
            stagger: 0.022,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: block,
              start: 'top 92%',
              end: 'bottom 6%',
              toggleActions: 'play reverse play reverse',
            },
          }
        );
      });

      // 2. Animate each text / content line independently as you scroll
      const lines = gsap.utils.toArray<HTMLElement>('[data-anim-line]', root);
      lines.forEach((line, idx) => {
        gsap.fromTo(
          line,
          {
            y: 22,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            delay: Math.min((idx % 4) * 0.05, 0.2),
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: line,
              start: 'top 94%',
              end: 'bottom 4%',
              toggleActions: 'play reverse play reverse',
            },
          }
        );
      });

      // 3. Animate each image & video frame (curtain wipe + scale + scroll parallax)
      const mediaBoxes = gsap.utils.toArray<HTMLElement>('[data-anim-media]', root);
      mediaBoxes.forEach((box) => {
        const mediaEl = box.querySelector<HTMLElement>('img, video, svg');

        gsap.fromTo(
          box,
          {
            clipPath: 'inset(10% 0% 10% 0% round 10px)',
            opacity: 0.25,
          },
          {
            clipPath: 'inset(0% 0% 0% 0% round 10px)',
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: box,
              start: 'top 92%',
              end: 'bottom 6%',
              toggleActions: 'play reverse play reverse',
            },
          }
        );

        if (mediaEl) {
          gsap.fromTo(
            mediaEl,
            { scale: 1.12, yPercent: -4 },
            {
              scale: 1.0,
              yPercent: 4,
              ease: 'none',
              scrollTrigger: {
                trigger: box,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            }
          );
        }
      });
    }, root);

    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 60);

    return () => {
      window.clearTimeout(refreshId);
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
