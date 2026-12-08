import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { PORTFOLIO_CATEGORIES, STUDIO_IMAGES } from '../../data/studioData';
import {
  createPortfolioItem,
  createTeamMember,
  deletePortfolioItem,
  deleteTeamMember,
  fetchPortfolioItems,
  fetchTeamMembers,
} from '../../firebase/firestore';
import type { PortfolioCategory, PortfolioItem, TeamMember } from '../../types';

export function AdminPortfolioTeamManager({ mode }: { mode: 'portfolio' | 'team' }) {
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);

  // Portfolio form
  const [pTitle, setPTitle] = useState('');
  const [pCat, setPCat] = useState<PortfolioCategory>('Commercial Projects');
  const [pClient, setPClient] = useState('');
  const [pYear, setPYear] = useState('2026');
  const [pSummary, setPSummary] = useState('');
  const [pMediaUrl, setPMediaUrl] = useState(STUDIO_IMAGES.commercialAuto);

  // Team form
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('');
  const [tBio, setTBio] = useState('');
  const [tPhoto, setTPhoto] = useState(STUDIO_IMAGES.directorPortrait);
  const [tSocial, setTSocial] = useState('');

  const loadData = async () => {
    if (mode === 'portfolio') {
      setPortfolio(await fetchPortfolioItems());
    } else {
      setTeam(await fetchTeamMembers());
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, [mode]);

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    await createPortfolioItem({
      title: pTitle.trim(),
      category: pCat,
      clientLabel: pClient.trim() || 'Studio Production',
      year: pYear.trim() || '2026',
      summary: pSummary.trim(),
      details: pSummary.trim(),
      mediaUrl: pMediaUrl.trim(),
      mediaType: 'image',
      aspect: 'standard',
      featured: false,
    });
    setPTitle('');
    setPClient('');
    setPSummary('');
    await loadData();
  };

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    await createTeamMember({
      name: tName.trim(),
      role: tRole.trim(),
      bio: tBio.trim(),
      photoUrl: tPhoto.trim(),
      socialUrl: tSocial.trim(),
      orderIndex: team.length + 1,
    });
    setTName('');
    setTRole('');
    setTBio('');
    setTSocial('');
    await loadData();
  };

  if (mode === 'portfolio') {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-display text-3xl uppercase text-white">Portfolio Management</h2>
          <p className="text-sm text-[#888888] mt-1">
            Publish verified creative work to the public portfolio gallery.
          </p>
        </div>

        <form
          onSubmit={handleAddPortfolio}
          className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-4"
        >
          <div className="grid sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              placeholder="Project Title *"
              className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
            />
            <select
              value={pCat}
              onChange={(e) => setPCat(e.target.value as PortfolioCategory)}
              className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
            >
              {PORTFOLIO_CATEGORIES.filter((c) => c !== 'All Projects').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={pClient}
              onChange={(e) => setPClient(e.target.value)}
              placeholder="Client / Production Label"
              className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <input
              type="text"
              value={pYear}
              onChange={(e) => setPYear(e.target.value)}
              placeholder="Year (e.g., 2026)"
              className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
            />
            <input
              type="text"
              required
              value={pMediaUrl}
              onChange={(e) => setPMediaUrl(e.target.value)}
              placeholder="Media Asset URL *"
              className="sm:col-span-2 px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
            />
          </div>
          <textarea
            rows={2}
            required
            value={pSummary}
            onChange={(e) => setPSummary(e.target.value)}
            placeholder="Project summary & production details *"
            className="w-full px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>ADD PORTFOLIO PROJECT</span>
          </button>
        </form>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {portfolio.map((item) => (
            <div
              key={item.id}
              className="bg-[#111111] border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#FF9D42]">
                  {item.category} · {item.year}
                </p>
                <h3 className="text-base font-semibold text-white mt-1">{item.title}</h3>
                <p className="text-xs text-[#888888] mt-1">{item.summary}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deletePortfolioItem(item.id);
                  await loadData();
                }}
                className="self-end p-2 rounded bg-[#1A1A1D] hover:text-red-400 text-white cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl uppercase text-white">Team Management</h2>
        <p className="text-sm text-[#888888] mt-1">
          Manage creative team profiles displayed on the public website.
        </p>
      </div>

      <form
        onSubmit={handleAddTeam}
        className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={tName}
            onChange={(e) => setTName(e.target.value)}
            placeholder="Member Name *"
            className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
          />
          <input
            type="text"
            required
            value={tRole}
            onChange={(e) => setTRole(e.target.value)}
            placeholder="Role (e.g., Lead Colorist) *"
            className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={tPhoto}
            onChange={(e) => setTPhoto(e.target.value)}
            placeholder="Photo URL"
            className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
          />
          <input
            type="text"
            value={tSocial}
            onChange={(e) => setTSocial(e.target.value)}
            placeholder="Social / WhatsApp URL"
            className="px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
          />
        </div>
        <textarea
          rows={2}
          required
          value={tBio}
          onChange={(e) => setTBio(e.target.value)}
          placeholder="Short Bio *"
          className="w-full px-4 py-2.5 rounded bg-[#080808] border border-white/15 text-sm text-white"
        />
        <button
          type="submit"
          className="px-5 py-2.5 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>ADD TEAM MEMBER</span>
        </button>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {team.map((m) => (
          <div
            key={m.id}
            className="bg-[#111111] border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <p className="text-xs text-[#FF9D42]">{m.role}</p>
              <h3 className="text-base font-semibold text-white mt-1">{m.name}</h3>
              <p className="text-xs text-[#888888] mt-1">{m.bio}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await deleteTeamMember(m.id);
                await loadData();
              }}
              className="self-end p-2 rounded bg-[#1A1A1D] hover:text-red-400 text-white cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
