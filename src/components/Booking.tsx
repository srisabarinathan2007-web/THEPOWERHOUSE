import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Upload, Loader2, AlertCircle } from 'lucide-react';
import { SERVICES_LIST } from '../data/studioData';
import { useAuth } from '../context/AuthContext';
import {
  createAuthenticatedBooking,
  createProjectFileRecord,
} from '../firebase/firestore';
import { uploadFileWithProgress, validateProjectFile } from '../firebase/storage';
import { AnimatedLetters, useScrollLineAnimations } from './ScrollRevealLine';

interface BookingProps {
  selectedService: string;
}

export function Booking({ selectedService }: BookingProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { firebaseUser, loginClientWithGoogle } = useAuth();

  useScrollLineAnimations(sectionRef);

  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [serviceName, setServiceName] = useState(selectedService || SERVICES_LIST[0].title);
  const [preferredDate, setPreferredDate] = useState('');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('Contact for Pricing');
  const [description, setDescription] = useState('');
  const [referenceFile, setReferenceFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    bookingCode: string;
    savedMode: 'firestore' | 'server';
  } | null>(null);

  useEffect(() => {
    if (selectedService) {
      setServiceName(selectedService);
    }
  }, [selectedService]);

  useEffect(() => {
    if (firebaseUser) {
      if (!fullName && firebaseUser.displayName) setFullName(firebaseUser.displayName);
      if (!email && firebaseUser.email) setEmail(firebaseUser.email);
    }
  }, [firebaseUser, fullName, email]);

  const validateFields = (): string | null => {
    if (fullName.trim().length < 2) return 'Please enter your full name.';
    if (whatsapp.trim().length < 7) return 'Please enter a valid WhatsApp number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (!serviceName) return 'Please select a production service.';
    if (!preferredDate) return 'Please select a preferred booking date.';
    if (location.trim().length < 2) return 'Please specify the event or shooting location.';
    if (description.trim().length < 5) return 'Please provide a brief project description.';
    if (referenceFile) {
      const fileErr = validateProjectFile(referenceFile);
      if (fileErr) return fileErr;
    }
    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setErrorMsg(null);
    if (file) {
      const err = validateProjectFile(file);
      if (err) {
        setErrorMsg(err);
        setReferenceFile(null);
        return;
      }
    }
    setReferenceFile(file);
  };

  const submitToFirestore = async (uid: string, userEmail: string) => {
    const { id: bookingId, bookingCode } = await createAuthenticatedBooking({
      clientUid: uid,
      clientName: fullName.trim(),
      clientEmail: userEmail || email.trim(),
      whatsapp: whatsapp.trim(),
      serviceName,
      preferredDate,
      location: location.trim(),
      budget: budget.trim() || 'Contact for Pricing',
      description: description.trim(),
    });

    if (referenceFile) {
      const uploaded = await uploadFileWithProgress(referenceFile, {
        onProgress: (pct) => setUploadProgress(pct),
      });
      await createProjectFileRecord({
        bookingId,
        clientUid: uid,
        uploadedByUid: uid,
        uploaderRole: 'client',
        category: referenceFile.type.startsWith('video/')
          ? 'Reference Videos'
          : referenceFile.type.startsWith('image/')
          ? 'Inspiration Images'
          : referenceFile.type.startsWith('audio/')
          ? 'Audio References'
          : 'Project Documents',
        title: `Booking Reference — ${referenceFile.name}`,
        description: 'Uploaded during initial project booking.',
        fileName: uploaded.fileName,
        mimeType: uploaded.mimeType,
        fileSize: uploaded.fileSize,
        storageKey: uploaded.storageKey,
        isPublished: true,
        allowDownload: true,
      });
    }

    setConfirmedBooking({ bookingCode, savedMode: 'firestore' });
  };

  const handleBookingSubmit = async (e: React.FormEvent, useGoogleAuth: boolean) => {
    e.preventDefault();
    setErrorMsg(null);
    setConfirmedBooking(null);

    const validationError = validateFields();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      if (firebaseUser) {
        await submitToFirestore(firebaseUser.uid, firebaseUser.email || email);
      } else if (useGoogleAuth) {
        const user = await loginClientWithGoogle();
        await submitToFirestore(user.uid, user.email || email);
      } else {
        const res = await fetch('/api/bookings/guest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientName: fullName.trim(),
            clientEmail: email.trim(),
            whatsapp: whatsapp.trim(),
            serviceName,
            preferredDate,
            location: location.trim(),
            budget: budget.trim() || 'Contact for Pricing',
            description: description.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.bookingCode) {
          throw new Error(data.error || 'Unable to save booking request.');
        }
        setConfirmedBooking({ bookingCode: data.bookingCode, savedMode: 'server' });
      }

      setDescription('');
      setReferenceFile(null);
      setUploadProgress(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="booking"
      className="py-20 lg:py-28 bg-[#0A0A0A] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Left Info Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p
                data-anim-line=""
                className="text-xs font-semibold tracking-[0.22em] uppercase text-[#FF6A00]"
              >
                06. PROJECT BRIEF
              </p>
              <h2
                data-anim-letters=""
                className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white"
              >
                <AnimatedLetters text="BOOK YOUR PROJECT" />
              </h2>
              <p data-anim-line="" className="text-base text-[#B4B4B4] leading-relaxed">
                Share your production schedule, location, and creative vision. Every confirmed
                submission receives a unique Booking ID tracked live inside your Client Portal.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-[#111111] border border-white/10 space-y-4">
              <p
                data-anim-line=""
                className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF9D42]"
              >
                Production Workflow
              </p>
              <ol className="space-y-3 text-sm text-[#B8B8B8]">
                <li data-anim-line="" className="flex gap-3">
                  <span className="font-mono-tabular text-[#FF6A00]">01</span>
                  <span>Submit your project brief and optional reference files.</span>
                </li>
                <li data-anim-line="" className="flex gap-3">
                  <span className="font-mono-tabular text-[#FF6A00]">02</span>
                  <span>Our producers review availability, assign crew, and confirm scope.</span>
                </li>
                <li data-anim-line="" className="flex gap-3">
                  <span className="font-mono-tabular text-[#FF6A00]">03</span>
                  <span>Track progress, review preview cuts, and download final masters in your portal.</span>
                </li>
              </ol>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 bg-[#111111] border border-white/10 rounded-xl p-6 sm:p-8">
            {confirmedBooking ? (
              <div className="py-8 space-y-5">
                <div className="flex items-center gap-3 text-[#FF6A00]">
                  <CheckCircle2 className="w-8 h-8 shrink-0" />
                  <h3 className="font-display text-3xl uppercase text-white">
                    Booking Saved Successfully
                  </h3>
                </div>
                <p className="text-sm text-[#C4C4C4] leading-relaxed">
                  Your production brief has been recorded in our database and our producers have
                  been notified.
                </p>
                <div className="p-4 rounded-lg bg-[#080808] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.15em] text-[#888888]">
                      Unique Booking ID
                    </p>
                    <p className="font-mono-tabular text-2xl font-bold text-[#FF6A00]">
                      {confirmedBooking.bookingCode}
                    </p>
                  </div>
                  <Link
                    to={firebaseUser ? '/client' : '/client-login'}
                    className="px-5 py-2.5 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md transition-colors"
                  >
                    {firebaseUser ? 'Track in Client Portal' : 'Sign in with Google to Track'}
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmedBooking(null)}
                  className="text-xs uppercase tracking-[0.14em] text-[#888888] hover:text-white cursor-pointer"
                >
                  Submit Another Booking
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => handleBookingSubmit(e, false)} className="space-y-5">
                {errorMsg && (
                  <div className="p-4 rounded-lg bg-red-950/60 border border-red-500/40 flex items-start gap-3 text-sm text-red-200">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div data-anim-line="" className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                      Full Name *
                    </span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                      WhatsApp Number *
                    </span>
                    <input
                      type="tel"
                      required
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                    />
                  </label>
                </div>

                <div data-anim-line="" className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                      Email Address *
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                      Select Service *
                    </span>
                    <select
                      value={serviceName}
                      onChange={(e) => setServiceName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                    >
                      {SERVICES_LIST.map((s) => (
                        <option key={s.id} value={s.title}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div data-anim-line="" className="grid sm:grid-cols-3 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                      Preferred Date *
                    </span>
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                      Location *
                    </span>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="City / Venue"
                      className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                      Estimated Budget
                    </span>
                    <input
                      type="text"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="Contact for Pricing"
                      className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                    />
                  </label>
                </div>

                <label data-anim-line="" className="block space-y-1.5">
                  <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                    Project Description *
                  </span>
                  <textarea
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your vision, deliverables, runtime, mood references, or shoot requirements..."
                    className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white resize-none"
                  />
                </label>

                <div data-anim-line="" className="space-y-1.5">
                  <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8] block">
                    Reference Upload (Optional · Video, Image, Audio or PDF up to 100 MB)
                  </span>
                  <label className="flex items-center justify-between gap-4 px-4 py-3 rounded-md bg-[#080808] border border-dashed border-white/20 hover:border-[#FF6A00] cursor-pointer transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <Upload className="w-4 h-4 text-[#FF6A00] shrink-0" />
                      <span className="text-sm text-[#B8B8B8] truncate">
                        {referenceFile
                          ? `${referenceFile.name} (${(referenceFile.size / (1024 * 1024)).toFixed(2)} MB)`
                          : firebaseUser
                          ? 'Attach reference file to save directly to your project...'
                          : 'Attach file (uploaded immediately when submitting with Google Sign-In)'}
                      </span>
                    </div>
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="sr-only"
                      accept="video/*,image/*,audio/*,.pdf,.doc,.docx,.txt"
                    />
                  </label>
                  {uploadProgress > 0 && submitting && (
                    <div className="h-1.5 w-full bg-[#1C1C1E] rounded-full overflow-hidden mt-2">
                      <div
                        className="h-full bg-[#FF6A00] transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  )}
                </div>

                <div data-anim-line="" className="pt-2 flex flex-wrap gap-3">
                  {firebaseUser ? (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 px-6 bg-[#FF6A00] hover:bg-[#FF9D42] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{submitting ? 'SAVING BOOKING...' : 'SUBMIT BOOKING'}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={(e) => handleBookingSubmit(e as unknown as React.FormEvent, true)}
                        className="flex-1 min-w-[220px] py-3.5 px-5 bg-[#FF6A00] hover:bg-[#FF9D42] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>SIGN IN WITH GOOGLE &amp; BOOK</span>
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 min-w-[200px] py-3.5 px-5 bg-[#18181A] hover:border-[#FF6A00] border border-white/15 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md transition-colors cursor-pointer"
                      >
                        SUBMIT INQUIRY DIRECTLY
                      </button>
                    </>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
