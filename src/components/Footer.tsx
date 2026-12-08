import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { CONTACTS } from '../data/studioData';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);

  useScrollLineAnimations(footerRef);

  return (
    <footer ref={footerRef} className="bg-[#050505] border-t border-white/10 py-14">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="grid md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <h3
              data-anim-letters=""
              className="font-display text-2xl font-bold tracking-[0.12em] uppercase text-white"
            >
              <AnimatedLetters text="THE POWER HOUSE" />
            </h3>
            <p
              data-anim-line=""
              className="text-xs tracking-[0.22em] uppercase text-[#FF6A00]"
            >
              WE CREATE. WE CAPTURE. WE INSPIRE.
            </p>
            <p data-anim-line="" className="text-sm text-[#888888] max-w-sm">
              BEYOND THE FRAME. INTO THE EXPERIENCE. International creative media production,
              photography, and post-production studio.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p data-anim-line="" className="text-xs uppercase tracking-[0.18em] text-[#888888]">
              Navigation
            </p>
            <div data-anim-line="" className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-[#B8B8B8]">
              <a href="/#home" className="hover:text-[#FF6A00] transition-colors">
                Home
              </a>
              <a href="/#about" className="hover:text-[#FF6A00] transition-colors">
                About
              </a>
              <a href="/#services" className="hover:text-[#FF6A00] transition-colors">
                Services
              </a>
              <a href="/#portfolio" className="hover:text-[#FF6A00] transition-colors">
                Portfolio
              </a>
              <a href="/#team" className="hover:text-[#FF6A00] transition-colors">
                Our Team
              </a>
              <a href="/#contact" className="hover:text-[#FF6A00] transition-colors">
                Contact
              </a>
              <Link to="/admin-login" className="hover:text-[#FF6A00] transition-colors">
                Admin Login
              </Link>
              <Link to="/client-login" className="hover:text-[#FF6A00] transition-colors">
                Client Login
              </Link>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p data-anim-line="" className="text-xs uppercase tracking-[0.18em] text-[#888888]">
              Direct Contacts
            </p>
            <div className="space-y-2 text-sm text-[#D4D4D4]">
              {CONTACTS.map((c) => (
                <div key={c.name} data-anim-line="">
                  <a
                    href={c.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FF6A00] transition-colors font-mono-tabular"
                  >
                    {c.name} – {c.phoneDisplay}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          data-anim-line=""
          className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#888888]"
        >
          <p>© 2026 THE POWER HOUSE. ALL RIGHTS RESERVED.</p>
          <div className="flex items-center gap-4">
            <a href="/#contact" className="hover:text-white transition-colors">
              Instagram (Studio Placeholder)
            </a>
            <span aria-hidden="true">·</span>
            <a href="/#contact" className="hover:text-white transition-colors">
              YouTube (Studio Placeholder)
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
