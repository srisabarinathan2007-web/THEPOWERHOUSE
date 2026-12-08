import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { updateClientProfile } from '../../firebase/auth';
import type { UserProfile } from '../../types';

interface ClientProfileViewProps {
  profile: UserProfile | null;
  onUpdated: () => Promise<void>;
}

export function ClientProfileView({ profile, onUpdated }: ClientProfileViewProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [company, setCompany] = useState(profile?.company || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSaved(false);
    setErrorMsg(null);
    try {
      await updateClientProfile(profile.uid, { displayName, phone, company });
      await onUpdated();
      setSaved(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display text-3xl uppercase text-white">My Profile</h2>
        <p className="text-sm text-[#888888] mt-1">
          Keep your contact details current for production coordination and delivery alerts.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-5"
      >
        {saved && (
          <div className="p-3.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Profile updated successfully.</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3.5 rounded bg-red-950/60 border border-red-500/40 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">Email (Verified)</span>
          <input
            type="email"
            disabled
            value={profile?.email || ''}
            className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/10 text-sm text-[#888888]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">Full Name</span>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
            Phone / WhatsApp Number
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
            Organization / Brand (Optional)
          </span>
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company or Event Name"
            className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md transition-colors cursor-pointer"
        >
          {saving ? 'SAVING...' : 'SAVE PROFILE'}
        </button>
      </form>
    </div>
  );
}
