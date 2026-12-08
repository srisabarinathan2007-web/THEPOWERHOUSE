import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SERVICES_LIST, type ServiceItem } from '../data/studioData';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

function ServiceGraphic({ item }: { item: ServiceItem }) {
  if (item.image) {
    return (
      <div
        data-anim-media=""
        className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#0C0C0C]"
      >
        <img
          src={item.image}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-black/30 to-transparent" />
      </div>
    );
  }

  // Bespoke inline architectural optical/film visuals for services beyond the 6-image platform batch
  return (
    <div
      data-anim-media=""
      className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#0D0D0F] flex items-center justify-center"
    >
      {item.visualType === 'shoot' && (
        <svg viewBox="0 0 320 160" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="gShoot" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#FF6A00" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0D0D0F" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="160" fill="url(#gShoot)" />
          <circle cx="160" cy="80" r="54" fill="none" stroke="#FF6A00" strokeOpacity="0.5" strokeWidth="1.5" />
          <circle cx="160" cy="80" r="38" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="160" cy="80" r="18" fill="#111111" stroke="#FF9D42" strokeWidth="2" />
          <line x1="20" y1="80" x2="100" y2="80" stroke="#FFFFFF" strokeOpacity="0.16" />
          <line x1="220" y1="80" x2="300" y2="80" stroke="#FFFFFF" strokeOpacity="0.16" />
        </svg>
      )}
      {item.visualType === 'reels' && (
        <svg viewBox="0 0 320 160" className="w-full h-full" aria-hidden="true">
          <rect x="122" y="18" width="76" height="124" rx="10" fill="#141416" stroke="#FF6A00" strokeWidth="1.5" />
          <rect x="64" y="34" width="44" height="92" rx="6" fill="#101012" stroke="#FFFFFF" strokeOpacity="0.15" />
          <rect x="212" y="34" width="44" height="92" rx="6" fill="#101012" stroke="#FFFFFF" strokeOpacity="0.15" />
          <polygon points="152,68 174,80 152,92" fill="#FF6A00" />
        </svg>
      )}
      {item.visualType === 'motion' && (
        <svg viewBox="0 0 320 160" className="w-full h-full" aria-hidden="true">
          <path
            d="M 24 115 C 85 115, 105 35, 160 80 C 215 125, 235 45, 296 45"
            fill="none"
            stroke="#FF6A00"
            strokeWidth="2.5"
          />
          <path
            d="M 24 128 C 95 128, 120 65, 175 95 C 225 120, 250 65, 296 65"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <circle cx="160" cy="80" r="6" fill="#FF9D42" />
          <circle cx="296" cy="45" r="5" fill="#FF6A00" />
        </svg>
      )}
    </div>
  );
}

interface ServicesProps {
  onSelectService: (serviceTitle: string) => void;
}

export function Services({ onSelectService }: ServicesProps) {
  const sectionRef = useRef<HTMLElement>(null);
  useScrollLineAnimations(sectionRef);

  return (
    <section
      id="services"
      ref={sectionRef}
      className="py-20 lg:py-28 bg-[#0A0A0A] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p
              data-anim-line=""
              className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
            >
              02. PRODUCTION CAPABILITIES
            </p>
            <h2
              data-anim-letters=""
              className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white overflow-hidden"
            >
              <AnimatedLetters text="OUR SERVICES" />
            </h2>
          </div>
          <p data-anim-line="" className="text-sm text-[#888888] max-w-md">
            Select any production discipline below to launch a tailored booking brief with that
            service preselected.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICES_LIST.map((service) => (
            <article
              key={service.id}
              className="service-card-item service-card-border group rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <ServiceGraphic item={service} />
                <div className="p-5 space-y-2.5">
                  <div
                    data-anim-line=""
                    className="flex items-center justify-between text-xs text-[#888888]"
                  >
                    <span className="font-mono-tabular text-[#FF6A00]">{service.index}</span>
                    <span>Production Unit</span>
                  </div>
                  <h3
                    data-anim-letters=""
                    className="font-display text-xl font-bold uppercase tracking-wide text-white overflow-hidden"
                  >
                    <AnimatedLetters text={service.title} />
                  </h3>
                  <p data-anim-line="" className="text-sm text-[#A8A8A8] leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 space-y-4">
                <p
                  data-anim-line=""
                  className="text-xs text-[#888888] border-t border-white/8 pt-3"
                >
                  {service.deliverables}
                </p>
                <button
                  type="button"
                  data-anim-line=""
                  onClick={() => onSelectService(service.title)}
                  className="w-full py-2.5 px-4 rounded-md bg-[#18181A] hover:bg-[#FF6A00] border border-white/10 hover:border-[#FF6A00] text-white text-xs font-bold tracking-[0.12em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>BOOK THIS SERVICE</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
