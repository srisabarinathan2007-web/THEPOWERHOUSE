import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Shield, Sparkles } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function ClientLogin() {
  const { authReady, firebaseUser, loginClientWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && firebaseUser) {
      navigate('/client', { replace: true });
    }
  }, [authReady, firebaseUser, navigate]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await loginClientWithGoogle();
      navigate('/client', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 pt-24 pb-16">
        <div className="max-w-md w-full bg-[#111111] border border-white/10 rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#FF6A00]">
              THE POWER HOUSE · CLIENT ACCESS
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white">
              CLIENT LOGIN
            </h1>
            <p className="text-sm text-[#A8A8A8] leading-relaxed">
              Sign in with Google to track production orders, upload project reference files, and
              access your published previews and final masters.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-sm text-red-200">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3.5 px-5 bg-[#FF6A00] hover:bg-[#FF9D42] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{loading ? 'SIGNING IN...' : 'CONTINUE WITH GOOGLE'}</span>
          </button>

          <div className="pt-4 border-t border-white/10 space-y-3 text-xs text-[#888888]">
            <div className="flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-[#FF6A00] shrink-0 mt-0.5" />
              <span>
                Your profile, reference uploads, and project files are isolated strictly to your
                verified Google account.
              </span>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-white/80 hover:text-[#FF6A00] transition-colors pt-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Studio Home</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
