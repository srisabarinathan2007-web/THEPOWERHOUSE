import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function AdminLogin() {
  const { adminToken, setAdminSession } = useAuth();
  const navigate = useNavigate();

  const [checkingStatus, setCheckingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (adminToken) {
      navigate('/admin', { replace: true });
      return;
    }
    fetch('/api/admin/auth/status')
      .then((res) => res.json())
      .then((data) => {
        setConfigured(Boolean(data.configured));
      })
      .catch(() => setConfigured(true))
      .finally(() => setCheckingStatus(false));
  }, [adminToken, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!configured && password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = configured ? '/api/admin/auth/login' : '/api/admin/auth/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.token) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setAdminSession(data.token, data.username);
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to authenticate administrator.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 pt-24 pb-16">
        <div className="max-w-md w-full bg-[#111111] border border-white/10 rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#FF6A00]">
              THE POWER HOUSE · STUDIO CONTROL
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white">
              {configured ? 'ADMIN LOGIN' : 'INITIALIZE ADMIN ACCESS'}
            </h1>
            <p className="text-sm text-[#A8A8A8] leading-relaxed">
              {configured
                ? 'Authorized producers and studio administrators only. Credentials are verified securely on the server.'
                : 'No administrator credentials are set yet. Claim your studio admin username and password once (this setup locks permanently after submission).'}
            </p>
          </div>

          {checkingStatus ? (
            <div className="py-10 flex items-center justify-center text-sm text-[#888888] gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF6A00]" />
              <span>Verifying server configuration...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-sm text-red-200">
                  {errorMsg}
                </div>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                  Admin Username
                </span>
                <input
                  type="text"
                  required
                  minLength={3}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                  Password
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete={configured ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                />
              </label>

              {!configured && (
                <label className="block space-y-1.5">
                  <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                    Confirm Password
                  </span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password (min 8 chars)"
                    className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 bg-[#FF6A00] hover:bg-[#FF9D42] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {submitting
                    ? 'AUTHENTICATING...'
                    : configured
                    ? 'SIGN IN TO ADMIN DASHBOARD'
                    : 'CLAIM ADMIN CREDENTIALS'}
                </span>
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-white/10 space-y-3 text-xs text-[#888888]">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#FF6A00] shrink-0 mt-0.5" />
              <span>
                No public registration exists for administrator accounts. Sessions expire
                automatically.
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
