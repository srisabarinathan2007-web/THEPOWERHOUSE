import { useEffect, useRef, useState } from 'react';
import { ExternalLink, User } from 'lucide-react';
import { PLACEHOLDER_TEAM } from '../data/studioData';
import { fetchTeamMembers } from '../firebase/firestore';
import type { TeamMember } from '../types';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

export function Team() {
  const sectionRef = useRef<HTMLElement>(null);
  const [members, setMembers] = useState<TeamMember[]>(PLACEHOLDER_TEAM);

  useEffect(() => {
    let mounted = true;
    fetchTeamMembers()
      .then((live) => {
        if (mounted && live.length > 0) {
          setMembers(live);
        }
      })
      .catch(() => {
        // Fallback to studio placeholder profiles until admin updates team roster
      });
    return () => {
      mounted = false;
    };
  }, []);

  useScrollLineAnimations(sectionRef, [members.length]);

  return (
    <section
      ref={sectionRef}
      id="team"
      className="py-20 lg:py-28 bg-[#0A0A0A] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <p
              data-anim-line=""
              className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
            >
              04. DIRECTORS &amp; CREW
            </p>
            <h2
              data-anim-letters=""
              className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white"
            >
              <AnimatedLetters text="MEET THE CREATIVE TEAM" />
            </h2>
          </div>
          <p data-anim-line="" className="text-sm text-[#888888] max-w-md">
            Cinematographers, editors, colorists, and producers working as a unified studio unit.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {members.map((member) => {
            const safeSocial =
              member.socialUrl &&
              (member.socialUrl.startsWith('https://') ||
                member.socialUrl.startsWith('http://') ||
                member.socialUrl.startsWith('#'))
                ? member.socialUrl
                : '#contact';

            return (
              <article
                key={member.id}
                className="group bg-[#111111] border border-white/10 hover:border-[#FF6A00]/60 rounded-xl overflow-hidden transition-colors flex flex-col"
              >
                <div
                  data-anim-media=""
                  className="h-72 bg-[#161618] relative overflow-hidden border-b border-white/10"
                >
                  {member.photoUrl ? (
                    <img
                      src={member.photoUrl}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1A1A1D] to-[#0B0B0C]">
                      <User className="w-16 h-16 text-[#FF6A00]/60" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent" />
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p
                      data-anim-line=""
                      className="text-xs uppercase tracking-[0.16em] text-[#FF9D42]"
                    >
                      {member.role}
                    </p>
                    <h3
                      data-anim-letters=""
                      className="font-display text-2xl font-bold uppercase text-white"
                    >
                      <AnimatedLetters text={member.name} />
                    </h3>
                    <p data-anim-line="" className="text-sm text-[#A8A8A8] leading-relaxed">
                      {member.bio}
                    </p>
                  </div>

                  <div data-anim-line="" className="pt-4 border-t border-white/10">
                    <a
                      href={safeSocial}
                      target={safeSocial.startsWith('http') ? '_blank' : undefined}
                      rel={safeSocial.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:text-[#FF6A00] transition-colors"
                    >
                      <span>Connect Profile</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#FF6A00]" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
