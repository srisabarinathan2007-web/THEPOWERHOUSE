import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Hero } from '../components/Hero';
import { About } from '../components/About';
import { Services } from '../components/Services';
import { Portfolio } from '../components/Portfolio';
import { Team } from '../components/Team';
import { Packages } from '../components/Packages';
import { Booking } from '../components/Booking';
import { Contact } from '../components/Contact';
import { Footer } from '../components/Footer';
import { SERVICES_LIST } from '../data/studioData';

export default function Home() {
  const [selectedService, setSelectedService] = useState(SERVICES_LIST[0].title);
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 120);
      }
    }
  }, [location.hash]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleBookService = (serviceTitle: string) => {
    setSelectedService(serviceTitle);
    scrollToSection('booking');
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      <Navbar />
      <main>
        <Hero
          onExploreWork={() => scrollToSection('portfolio')}
          onBookProject={() => scrollToSection('booking')}
        />
        <About />
        <Services onSelectService={handleBookService} />
        <Portfolio />
        <Team />
        <Packages onBookPackage={handleBookService} />
        <Booking selectedService={selectedService} />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
