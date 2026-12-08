import { useRef, useState } from 'react';
import { Phone, MessageSquare, User, MapPin, Mail, CheckCircle2 } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CONTACTS } from '../data/studioData';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

export function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const { firebaseUser } = useAuth();

  useScrollLineAnimations(sectionRef);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSentOk(false);

    if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || message.trim().length < 5) {
      setErrorMsg('Please enter your name, a valid email address, and your message.');
      return;
    }

    setSending(true);
    try {
      if (firebaseUser) {
        await addDoc(collection(db, 'contact_messages'), {
          senderUid: firebaseUser.uid,
          name: name.trim().slice(0, 120),
          email: email.trim().slice(0, 160),
          phone: phone.trim().slice(0, 30),
          message: message.trim().slice(0, 2000),
          createdAt: serverTimestamp(),
        });
      } else {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            message: message.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Failed to send message.');
        }
      }
      setSentOk(true);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="py-20 lg:py-28 bg-[#080808] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="space-y-3 max-w-2xl">
          <p
            data-anim-line=""
            className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
          >
            07. DIRECT STUDIO DESK
          </p>
          <h2
            data-anim-letters=""
            className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white"
          >
            <AnimatedLetters text="LET'S CREATE SOMETHING POWERFUL." />
          </h2>
          <p data-anim-line="" className="text-base text-[#B4B4B4]">
            Have a project in mind? Contact our team and let&apos;s bring your ideas to life.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Two Dedicated Producer Contact Cards */}
          <div className="lg:col-span-6 space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              {CONTACTS.map((person) => (
                <article
                  key={person.name}
                  className="bg-[#111111] border border-white/10 hover:border-[#FF6A00] rounded-xl p-6 space-y-5 transition-colors"
                >
                  <div data-anim-line="" className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#1C1C1F] border border-[#FF6A00]/50 flex items-center justify-center text-[#FF6A00] shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h3
                        data-anim-letters=""
                        className="font-display text-2xl font-bold uppercase text-white"
                      >
                        <AnimatedLetters text={person.name} />
                      </h3>
                      <p className="text-xs text-[#888888]">{person.role}</p>
                    </div>
                  </div>

                  <div
                    data-anim-line=""
                    className="pt-2 border-t border-white/10 flex items-center gap-2.5 text-sm text-[#D4D4D4]"
                  >
                    <Phone className="w-4 h-4 text-[#FF6A00]" />
                    <span className="font-mono-tabular">{person.phoneDisplay}</span>
                  </div>

                  <a
                    data-anim-line=""
                    href={person.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 rounded-md bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.12em] transition-colors flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WHATSAPP {person.name.toUpperCase()}</span>
                  </a>
                </article>
              ))}
            </div>

            <div className="bg-[#111111] border border-white/10 rounded-xl p-6 grid sm:grid-cols-2 gap-4 text-sm">
              <div data-anim-line="" className="space-y-1">
                <p className="text-xs uppercase tracking-[0.14em] text-[#888888] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#FF6A00]" />
                  <span>Studio Email</span>
                </p>
                <p className="text-white font-medium">studio@thepowerhouse.media</p>
              </div>
              <div data-anim-line="" className="space-y-1">
                <p className="text-xs uppercase tracking-[0.14em] text-[#888888] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FF6A00]" />
                  <span>Studio Base</span>
                </p>
                <p className="text-white font-medium">Chennai &amp; Bengaluru · Worldwide</p>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <div className="lg:col-span-6 bg-[#111111] border border-white/10 rounded-xl p-6 sm:p-8">
            <h3
              data-anim-letters=""
              className="font-display text-2xl uppercase text-white mb-4"
            >
              <AnimatedLetters text="Send a Direct Message" />
            </h3>
            {sentOk && (
              <div className="mb-4 p-4 rounded-lg bg-emerald-950/60 border border-emerald-500/40 flex items-center gap-2.5 text-sm text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Message received. Our producers will reply shortly.</span>
              </div>
            )}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-sm text-red-200">
                {errorMsg}
              </div>
            )}
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div data-anim-line="" className="grid sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name *"
                  className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                />
              </div>
              <div data-anim-line="">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone / WhatsApp Number (optional)"
                  className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                />
              </div>
              <div data-anim-line="">
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your project, shoot dates, or question *"
                  className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white resize-none"
                />
              </div>
              <div data-anim-line="">
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full py-3 px-5 bg-[#FF6A00] hover:bg-[#FF9D42] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md transition-colors cursor-pointer"
                >
                  {sending ? 'SENDING...' : 'SEND MESSAGE'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
