import { useEffect, useRef, useState } from 'react';
import { Maximize2, X, Play } from 'lucide-react';
import {
  PLACEHOLDER_PORTFOLIO,
  PORTFOLIO_CATEGORIES,
} from '../data/studioData';
import { fetchPortfolioItems } from '../firebase/firestore';
import type { PortfolioCategory, PortfolioItem } from '../types';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

export function Portfolio() {
  const [activeCategory, setActiveCategory] = useState<'All Projects' | PortfolioCategory>('All Projects');
  const [items, setItems] = useState<PortfolioItem[]>(PLACEHOLDER_PORTFOLIO);
  const [selectedProject, setSelectedProject] = useState<PortfolioItem | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let mounted = true;
    fetchPortfolioItems()
      .then((liveItems) => {
        if (mounted && liveItems.length > 0) {
          setItems(liveItems);
        }
      })
      .catch(() => {
        // Keep curated placeholder showcase if public read hasn't been populated yet
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered =
    activeCategory === 'All Projects'
      ? items
      : items.filter((item) => item.category === activeCategory);

  useScrollLineAnimations(sectionRef, [activeCategory, items.length]);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const videos = Array.from(root.querySelectorAll<HTMLVideoElement>('video[data-scroll-video]'));
    if (videos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const vid = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) {
            vid.play().catch(() => {});
          } else {
            vid.pause();
          }
        });
      },
      { threshold: 0.25 }
    );

    videos.forEach((v) => observer.observe(v));
    return () => observer.disconnect();
  }, [filtered.length, activeCategory]);

  return (
    <section
      id="portfolio"
      ref={sectionRef}
      className="py-20 lg:py-28 bg-[#080808] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3">
            <p
              data-anim-line=""
              className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
            >
              03. SELECTED REELS &amp; FRAMES
            </p>
            <h2
              data-anim-letters=""
              className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white overflow-hidden"
            >
              <AnimatedLetters text="OUR CREATIVE WORK" />
            </h2>
          </div>

          <div
            data-anim-line=""
            className="flex flex-wrap gap-1.5 p-1 bg-[#111111] border border-white/10 rounded-lg"
          >
            {PORTFOLIO_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FF6A00] text-white'
                      : 'text-[#9A9A9A] hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div
            data-anim-line=""
            className="p-12 rounded-xl bg-[#111111] border border-white/10 text-center space-y-2"
          >
            <p className="text-base font-semibold text-white">
              No projects listed under {activeCategory} yet.
            </p>
            <p className="text-sm text-[#888888]">
              Select All Projects to view our studio showcase or upload new works from the Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((project, idx) => {
              const isWide = idx === 0 && filtered.length >= 4;
              return (
                <article
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  className={`group relative rounded-xl overflow-hidden bg-[#111111] border border-white/10 hover:border-[#FF6A00]/70 transition-colors cursor-pointer ${
                    isWide ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div
                    data-anim-media=""
                    className={`relative w-full overflow-hidden ${isWide ? 'h-80 sm:h-96' : 'h-72'}`}
                  >
                    {project.mediaType === 'video' ? (
                      <video
                        data-scroll-video=""
                        src={project.mediaUrl}
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <img
                        src={project.mediaUrl}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

                    <div className="absolute top-4 right-4 w-9 h-9 rounded-md bg-black/70 border border-white/15 flex items-center justify-center text-white group-hover:border-[#FF6A00] group-hover:text-[#FF6A00] transition-colors">
                      {project.mediaType === 'video' ? (
                        <Play className="w-4 h-4" />
                      ) : (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 p-6 space-y-1.5">
                      <div data-anim-line="" className="flex items-center gap-2 text-xs text-[#FF9D42]">
                        <span>{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.clientLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{project.year}</span>
                      </div>
                      <h3
                        data-anim-letters=""
                        className="font-display text-2xl font-bold uppercase tracking-wide text-white overflow-hidden"
                      >
                        <AnimatedLetters text={project.title} />
                      </h3>
                      <p data-anim-line="" className="text-sm text-[#B8B8B8] line-clamp-2">
                        {project.summary}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox / Project Details Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#111111] border border-white/15 rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-72 sm:h-[440px] bg-black">
              {selectedProject.mediaType === 'video' ? (
                <video
                  src={selectedProject.mediaUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              ) : (
                <img
                  src={selectedProject.mediaUrl}
                  alt={selectedProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project preview"
                className="absolute top-4 right-4 w-10 h-10 rounded-md bg-black/80 border border-white/20 text-white hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#FF9D42]">
                <span>{selectedProject.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedProject.clientLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{selectedProject.year}</span>
              </div>
              <h3 className="font-display text-3xl font-bold uppercase text-white">
                {selectedProject.title}
              </h3>
              <p className="text-sm sm:text-base text-[#C4C4C4] leading-relaxed">
                {selectedProject.details || selectedProject.summary}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
