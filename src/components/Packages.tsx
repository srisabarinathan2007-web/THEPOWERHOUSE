import { useRef } from 'react';
import { Check, ArrowUpRight } from 'lucide-react';
import { PACKAGES_LIST } from '../data/studioData';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

interface PackagesProps {
  onBookPackage: (serviceTitle: string) => void;
}

export function Packages({ onBookPackage }: PackagesProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useScrollLineAnimations(sectionRef);

  return (
    <section
      ref={sectionRef}
      id="packages"
      className="py-20 lg:py-28 bg-[#080808] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <p
              data-anim-line=""
              className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
            >
              05. PRODUCTION TIERS
            </p>
            <h2
              data-anim-letters=""
              className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white"
            >
              <AnimatedLetters text="STUDIO PACKAGES" />
            </h2>
          </div>
          <p data-anim-line="" className="text-sm text-[#888888] max-w-md">
            Tailored production scopes configured around your shooting schedule, crew size, and
            deliverables.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PACKAGES_LIST.map((pkg) => (
            <article
              key={pkg.id}
              className="bg-[#111111] border border-white/10 hover:border-[#FF6A00]/65 rounded-xl p-7 flex flex-col justify-between space-y-6 transition-colors"
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <p data-anim-line="" className="text-xs text-[#888888]">
                    {pkg.audience}
                  </p>
                  <h3
                    data-anim-letters=""
                    className="font-display text-2xl font-bold uppercase text-white"
                  >
                    <AnimatedLetters text={pkg.category} />
                  </h3>
                </div>

                <div
                  data-anim-line=""
                  className="py-3 border-y border-white/10 flex items-baseline justify-between"
                >
                  <span className="text-xs uppercase tracking-[0.16em] text-[#888888]">
                    Investment
                  </span>
                  <span className="font-display text-xl uppercase tracking-wide text-[#FF6A00]">
                    Contact for Pricing
                  </span>
                </div>

                <p data-anim-line="" className="text-sm text-[#B4B4B4] leading-relaxed">
                  {pkg.summary}
                </p>

                <ul className="space-y-2.5 pt-2">
                  {pkg.includes.map((line) => (
                    <li
                      key={line}
                      data-anim-line=""
                      className="flex items-start gap-2.5 text-sm text-[#D4D4D4]"
                    >
                      <Check className="w-4 h-4 text-[#FF6A00] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                data-anim-line=""
                onClick={() => onBookPackage(pkg.serviceTarget)}
                className="w-full py-3 px-4 bg-[#19191C] hover:bg-[#FF6A00] border border-white/15 hover:border-[#FF6A00] text-white text-xs font-bold tracking-[0.14em] uppercase rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>BOOK NOW</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
