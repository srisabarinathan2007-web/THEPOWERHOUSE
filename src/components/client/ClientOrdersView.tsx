import { useState } from 'react';
import { Calendar, MapPin, UserCheck, ChevronRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { ORDER_STATUSES, type BookingOrder } from '../../types';
import { clientRequestRevision } from '../../firebase/firestore';

interface ClientOrdersViewProps {
  orders: BookingOrder[];
}

export function ClientOrdersView({ orders }: ClientOrdersViewProps) {
  const [selectedOrder, setSelectedOrder] = useState<BookingOrder | null>(null);
  const [revisionText, setRevisionText] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);
  const [revSuccess, setRevSuccess] = useState(false);

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || revisionText.trim().length < 5) {
      setRevError('Please describe the requested changes (at least 5 characters).');
      return;
    }
    setSubmittingRev(true);
    setRevError(null);
    try {
      await clientRequestRevision(selectedOrder, revisionText);
      setRevSuccess(true);
      setRevisionText('');
      setSelectedOrder({ ...selectedOrder, status: 'Revision Requested', revisionNote: revisionText });
    } catch (err) {
      setRevError(err instanceof Error ? err.message : 'Unable to submit revision request.');
    } finally {
      setSubmittingRev(false);
    }
  };

  if (selectedOrder) {
    const stepIndex = ORDER_STATUSES.indexOf(selectedOrder.status);

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => {
            setSelectedOrder(null);
            setRevSuccess(false);
            setRevError(null);
          }}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#A8A8A8] hover:text-[#FF6A00] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Orders</span>
        </button>

        <div className="bg-[#111111] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/10">
            <div className="space-y-1">
              <p className="font-mono-tabular text-xs text-[#FF6A00]">
                {selectedOrder.bookingCode}
              </p>
              <h2 className="font-display text-3xl uppercase text-white">
                {selectedOrder.projectTitle}
              </h2>
              <p className="text-sm text-[#A8A8A8]">
                {selectedOrder.serviceName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">Current Status</p>
              <p className="text-base font-bold text-[#FF9D42] mt-0.5">{selectedOrder.status}</p>
            </div>
          </div>

          {/* 7-Step Order Pipeline */}
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.16em] text-[#888888]">Production Progress</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {ORDER_STATUSES.map((st, idx) => {
                const reached = stepIndex >= idx;
                return (
                  <div
                    key={st}
                    className={`p-3 rounded-lg border text-xs ${
                      reached
                        ? 'bg-[#FF6A00]/15 border-[#FF6A00] text-white'
                        : 'bg-[#0B0B0C] border-white/10 text-[#666666]'
                    }`}
                  >
                    <p className="font-mono-tabular text-[10px] text-[#FF9D42]">0{idx + 1}</p>
                    <p className="font-semibold mt-1 leading-tight">{st}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-4 rounded-lg bg-[#080808] border border-white/10">
              <p className="text-xs text-[#888888]">Booking Date</p>
              <p className="font-mono-tabular text-sm text-white mt-1">
                {selectedOrder.preferredDate}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#080808] border border-white/10">
              <p className="text-xs text-[#888888]">Target Deadline</p>
              <p className="font-mono-tabular text-sm text-white mt-1">
                {selectedOrder.deadline || 'To be confirmed'}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#080808] border border-white/10">
              <p className="text-xs text-[#888888]">Shooting Location</p>
              <p className="text-sm text-white mt-1">{selectedOrder.location}</p>
            </div>
            <div className="p-4 rounded-lg bg-[#080808] border border-white/10">
              <p className="text-xs text-[#888888]">Assigned Producer / Crew</p>
              <p className="text-sm text-white mt-1">
                {selectedOrder.assignedTeamMember || 'Assigning soon'}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">Project Brief</p>
            <p className="text-sm text-[#D4D4D4] leading-relaxed bg-[#080808] border border-white/10 rounded-lg p-4">
              {selectedOrder.description}
            </p>
          </div>

          {selectedOrder.status === 'Preview Ready' && (
            <form
              onSubmit={handleRevisionSubmit}
              className="pt-4 border-t border-white/10 space-y-3"
            >
              <h3 className="font-display text-xl uppercase text-white">
                Request Preview Revision
              </h3>
              <p className="text-xs text-[#888888]">
                Your preview is ready in Project Files. If you need edits, note timestamps or
                changes below.
              </p>
              {revError && (
                <div className="p-3 rounded bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{revError}</span>
                </div>
              )}
              <textarea
                rows={3}
                value={revisionText}
                onChange={(e) => setRevisionText(e.target.value)}
                placeholder="Describe revision notes (e.g., 00:42 tighten cut, warm up color grade)..."
                className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
              />
              <button
                type="submit"
                disabled={submittingRev}
                className="px-5 py-2.5 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md cursor-pointer"
              >
                {submittingRev ? 'SUBMITTING...' : 'SUBMIT REVISION REQUEST'}
              </button>
            </form>
          )}

          {revSuccess && (
            <div className="p-4 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200">
              Revision request sent to our editing team.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl uppercase text-white">My Orders</h2>
        <p className="text-sm text-[#888888] mt-1">
          Select any booking to inspect full production milestones, assigned crew, and briefs.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#111111] border border-white/10 text-center space-y-2">
          <p className="text-base font-semibold text-white">No bookings found for your account.</p>
          <p className="text-sm text-[#888888]">
            Submit a new project brief from the studio home page to begin tracking here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <article
              key={order.id}
              onClick={() => setSelectedOrder(order)}
              className="p-5 rounded-xl bg-[#111111] border border-white/10 hover:border-[#FF6A00] transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#888888]">
                  <span className="font-mono-tabular text-[#FF6A00] font-semibold">
                    {order.bookingCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{order.serviceName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#FF9D42] font-semibold">{order.status}</span>
                </div>
                <h3 className="text-lg font-semibold text-white">{order.projectTitle}</h3>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#A8A8A8]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#FF6A00]" />
                    <span className="font-mono-tabular">{order.preferredDate}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF6A00]" />
                    <span>{order.location}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#FF6A00]" />
                    <span>{order.assignedTeamMember || 'Unassigned'}</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-left md:text-right">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#888888]">Deadline</p>
                  <p className="font-mono-tabular text-xs text-white">
                    {order.deadline || 'Pending'}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-[#FF6A00]" />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
