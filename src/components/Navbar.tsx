import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { firebaseUser, adminToken } = useAuth();

  const handleSectionLink = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      return;
    }
    const id = hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems = [
    { label: 'HOME', hash: '#home' },
    { label: 'ABOUT', hash: '#about' },
    { label: 'SERVICES', hash: '#services' },
    { label: 'PORTFOLIO', hash: '#portfolio' },
    { label: 'OUR TEAM', hash: '#team' },
    { label: 'CONTACT', hash: '#contact' },
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#080808]/95 border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          onClick={() => handleSectionLink('#home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] rounded"
        >
          <span className="w-7 h-7 rounded border border-[#FF6A00] flex items-center justify-center shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF6A00] group-hover:scale-110 transition-transform" />
          </span>
          <span className="font-display text-lg sm:text-xl font-bold tracking-[0.12em] uppercase text-white">
            THE POWER HOUSE
          </span>
        </Link>

        {/* Zone 2: Center Navigation Links */}
        <nav className="hidden xl:flex items-center gap-7">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleSectionLink(item.hash)}
              className="text-xs font-semibold tracking-[0.14em] text-[#B8B8B8] hover:text-[#FF6A00] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#FF6A00]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Right Auth & Primary CTA */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <Link
            to={adminToken ? '/admin' : '/admin-login'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-[0.1em] uppercase text-white/90 border border-white/15 rounded-md hover:border-[#FF6A00] hover:text-[#FF6A00] transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF6A00]" />
            <span>{adminToken ? 'ADMIN PANEL' : 'ADMIN LOGIN'}</span>
          </Link>
          <Link
            to={firebaseUser ? '/client' : '/client-login'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-[0.1em] uppercase text-white/90 border border-white/15 rounded-md hover:border-[#FF6A00] hover:text-[#FF6A00] transition-colors whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#FF9D42]" />
            <span>{firebaseUser ? 'CLIENT PORTAL' : 'CLIENT LOGIN'}</span>
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('#booking')}
            className="px-4 py-2 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold tracking-[0.12em] uppercase rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            BOOK NOW
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden p-2.5 text-white hover:text-[#FF6A00] transition-colors rounded-md border border-white/15"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0D0D0D] border-b border-white/10 px-6 py-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSectionLink(item.hash)}
                className="text-left py-2.5 px-3 rounded bg-[#141414] text-xs font-semibold tracking-[0.14em] text-white hover:text-[#FF6A00] border border-white/5"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
            <Link
              to={adminToken ? '/admin' : '/admin-login'}
              onClick={() => setMobileOpen(false)}
              className="w-full py-3 px-4 rounded-md border border-white/15 text-center text-xs font-semibold tracking-[0.12em] uppercase text-white hover:border-[#FF6A00]"
            >
              {adminToken ? 'ADMIN PANEL' : 'ADMIN LOGIN'}
            </Link>
            <Link
              to={firebaseUser ? '/client' : '/client-login'}
              onClick={() => setMobileOpen(false)}
              className="w-full py-3 px-4 rounded-md border border-white/15 text-center text-xs font-semibold tracking-[0.12em] uppercase text-white hover:border-[#FF6A00]"
            >
              {firebaseUser ? 'CLIENT PORTAL' : 'CLIENT LOGIN'}
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('#booking')}
              className="w-full py-3 px-4 rounded-md bg-[#FF6A00] text-center text-xs font-bold tracking-[0.12em] uppercase text-white"
            >
              BOOK NOW
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
