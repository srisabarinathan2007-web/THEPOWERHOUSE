import { useRef } from 'react';
import { STUDIO_IMAGES } from '../data/studioData';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

const CAPABILITIES = [
  {
    label: 'Cinema Acquisition',
    detail: '4K / 6K RAW Production Workflow',
  },
  {
    label: 'Color & Finish',
    detail: 'Calibrated DaVinci Grading Suite',
  },
  {
    label: 'Multi-Crew Readiness',
    detail: 'Live Events, Commercials & Weddings',
  },
  {
    label: 'Client Portal Delivery',
    detail: 'Private Previews & Master Archiving',
  },
];

export function About() {
  const sectionRef = useRef<HTMLElement>(null);
  useScrollLineAnimations(sectionRef);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="py-20 lg:py-28 bg-[#080808] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-14">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Narrative */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <p
                data-anim-line=""
                className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
              >
                01. STUDIO IDENTITY
              </p>
              <h2
                data-anim-letters=""
                className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white overflow-hidden"
              >
                <AnimatedLetters text="WHO WE ARE" />
              </h2>
              <p
                data-anim-line=""
                className="text-base text-[#B4B4B4] leading-relaxed"
              >
                THE POWER HOUSE is a creative media production team dedicated to transforming
                ideas into powerful visual experiences. From photography and cinematic video
                production to professional editing and creative storytelling, we bring every
                moment to life.
              </p>
            </div>

            <div className="space-y-4 pt-6 border-t border-white/10">
              <p
                data-anim-line=""
                className="text-xs uppercase tracking-[0.18em] text-[#888888]"
              >
                Production Standards
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                {CAPABILITIES.map((cap) => (
                  <div
                    key={cap.label}
                    data-anim-line=""
                    className="p-4 rounded-lg bg-[#111111] border border-white/8"
                  >
                    <p className="text-sm font-semibold text-white">{cap.label}</p>
                    <p className="text-xs text-[#888888] mt-1">{cap.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Editorial Photography Grid */}
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            <div
              data-anim-media=""
              className="sm:col-span-2 relative overflow-hidden rounded-xl border border-white/10 bg-[#111111] min-h-[280px] lg:min-h-[340px]"
            >
              <img
                src={STUDIO_IMAGES.studioProduction}
                alt="THE POWER HOUSE cinema camera dolly rig on set with tungsten lighting"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-end p-6">
                <div data-anim-line="">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#FF9D42]">
                    On-Set Production
                  </p>
                  <p className="text-base font-semibold text-white mt-0.5">
                    Precision Dolly, Anamorphic Glass &amp; Studio Lighting
                  </p>
                </div>
              </div>
            </div>

            <div
              data-anim-media=""
              className="relative overflow-hidden rounded-xl border border-white/10 bg-[#111111] h-56"
            >
              <img
                src={STUDIO_IMAGES.directorPortrait}
                alt="Creative director operating optical cinema viewfinder"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-5">
                <p data-anim-line="" className="text-sm font-semibold text-white">
                  Director-Led Visual Framing
                </p>
              </div>
            </div>

            <div
              data-anim-media=""
              className="relative overflow-hidden rounded-xl border border-white/10 bg-[#111111] h-56"
            >
              <img
                src={STUDIO_IMAGES.commercialAuto}
                alt="Commercial automotive studio shoot with orange rim illumination"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-5">
                <p data-anim-line="" className="text-sm font-semibold text-white">
                  Commercial &amp; Brand Campaigns
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
