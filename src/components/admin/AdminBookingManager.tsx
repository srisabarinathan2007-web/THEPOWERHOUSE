import { useState } from 'react';
import { Check, X, FileText, Trash2, Sparkles } from 'lucide-react';
import {
  ORDER_STATUSES,
  type BookingOrder,
  type GuestBookingItem,
  type OrderStatus,
} from '../../types';
import {
  adminUpdateBooking,
  getBookingInternalNotes,
  saveBookingInternalNotes,
} from '../../firebase/firestore';

interface AdminBookingManagerProps {
  mode: 'requests' | 'orders' | 'projects';
  bookings: BookingOrder[];
  guestBookings: GuestBookingItem[];
  adminUsername: string;
  adminToken: string;
  onRefreshGuest: () => void;
}

export function AdminBookingManager({
  mode,
  bookings,
  guestBookings,
  adminUsername,
  adminToken,
  onRefreshGuest,
}: AdminBookingManagerProps) {
  const [selected, setSelected] = useState<BookingOrder | null>(null);
  const [status, setStatus] = useState<OrderStatus>('Booking Received');
  const [deadline, setDeadline] = useState('');
  const [assignedTeamMember, setAssignedTeamMember] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [feedback, setFeedback] = useState<string | null>(null);

  const openEditor = async (order: BookingOrder) => {
    setSelected(order);
    setStatus(order.status);
    setDeadline(order.deadline || '');
    setAssignedTeamMember(order.assignedTeamMember || 'Unassigned');
    setProjectTitle(order.projectTitle);
    setFeedback(null);
    try {
      const notes = await getBookingInternalNotes(order.id);
      setInternalNotes(notes);
    } catch {
      setInternalNotes('');
    }
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await adminUpdateBooking(selected.id, selected, {
        status,
        deadline,
        assignedTeamMember,
        projectTitle,
      });
      await saveBookingInternalNotes(selected.id, internalNotes, adminUsername);
      setFeedback('Order status, assignment, and internal notes updated.');
      setSelected({
        ...selected,
        status,
        deadline,
        assignedTeamMember,
        projectTitle,
      });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (order: BookingOrder, nextStatus: OrderStatus) => {
    await adminUpdateBooking(order.id, order, { status: nextStatus });
  };

  const handleDismissGuest = async (bookingCode: string) => {
    await fetch(`/api/bookings/guest/${encodeURIComponent(bookingCode)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    onRefreshGuest();
  };

  const baseList =
    mode === 'requests'
      ? bookings.filter((b) => ['Booking Received', 'Under Review'].includes(b.status))
      : mode === 'projects'
      ? bookings.filter((b) =>
          ['Confirmed', 'In Progress', 'Preview Ready', 'Revision Requested'].includes(b.status)
        )
      : bookings;

  const filteredList =
    statusFilter === 'ALL' ? baseList : baseList.filter((b) => b.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl uppercase text-white">
            {mode === 'requests'
              ? 'Booking Requests'
              : mode === 'projects'
              ? 'Active Project Management'
              : 'All Orders'}
          </h2>
          <p className="text-sm text-[#888888] mt-1">
            Review client briefs, confirm bookings, assign crew, set deadlines, and manage internal
            notes.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-md bg-[#111111] border border-white/15 text-xs text-white"
        >
          <option value="ALL">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Direct Guest Inquiries Queue */}
      {mode === 'requests' && guestBookings.length > 0 && (
        <div className="p-5 rounded-xl bg-[#16110C] border border-[#FF6A00]/40 space-y-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#FF9D42]">
            <Sparkles className="w-4 h-4" />
            <span>Direct Public Inquiries ({guestBookings.length})</span>
          </div>
          <p className="text-xs text-[#C4C4C4]">
            These inquiries were submitted before Google Sign-In. Clients automatically claim them
            upon Google Sign-In, or you can contact them directly via WhatsApp.
          </p>
          <div className="space-y-2.5">
            {guestBookings.map((gb) => (
              <div
                key={gb.bookingCode}
                className="p-4 rounded-lg bg-[#0D0D0E] border border-white/10 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono-tabular text-[#FF6A00]">
                    {gb.bookingCode} · {gb.preferredDate}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {gb.clientName} — {gb.serviceName}
                  </p>
                  <p className="text-xs text-[#A8A8A8]">
                    {gb.clientEmail} · {gb.whatsapp} · {gb.location}
                  </p>
                  <p className="text-xs text-[#888888]">{gb.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDismissGuest(gb.bookingCode)}
                  className="p-2 rounded bg-[#18181A] hover:text-red-400 text-[#888888] cursor-pointer"
                  title="Archive inquiry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orders List + Detail Editor */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className={`${selected ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
          {filteredList.length === 0 ? (
            <div className="p-10 rounded-xl bg-[#111111] border border-white/10 text-center text-sm text-[#888888]">
              No matching orders in this view.
            </div>
          ) : (
            filteredList.map((order) => (
              <article
                key={order.id}
                onClick={() => openEditor(order)}
                className={`p-5 rounded-xl border transition-colors cursor-pointer space-y-3 ${
                  selected?.id === order.id
                    ? 'bg-[#181310] border-[#FF6A00]'
                    : 'bg-[#111111] border-white/10 hover:border-white/30'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular text-[#FF6A00] font-semibold">
                        {order.bookingCode}
                      </span>
                      <span className="text-[#888888]">·</span>
                      <span className="text-[#FF9D42]">{order.status}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">{order.projectTitle}</h3>
                    <p className="text-xs text-[#A8A8A8]">
                      {order.clientName} ({order.clientEmail}) · {order.whatsapp}
                    </p>
                  </div>

                  <div className="text-right text-xs text-[#888888]">
                    <p>Date: <span className="font-mono-tabular text-white">{order.preferredDate}</span></p>
                    <p>Deadline: <span className="font-mono-tabular text-white">{order.deadline || 'Unset'}</span></p>
                  </div>
                </div>

                {['Booking Received', 'Under Review'].includes(order.status) && (
                  <div
                    className="flex items-center gap-2 pt-2 border-t border-white/10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(order, 'Confirmed')}
                      className="px-3 py-1.5 rounded bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirm Booking</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(order, 'Rejected')}
                      className="px-3 py-1.5 rounded bg-[#1D1D20] hover:bg-red-900/60 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>

        {selected && (
          <form
            onSubmit={handleSaveOrder}
            className="lg:col-span-5 bg-[#111111] border border-white/15 rounded-xl p-6 space-y-4 sticky top-6"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <p className="font-mono-tabular text-xs text-[#FF6A00]">{selected.bookingCode}</p>
                <h3 className="font-display text-2xl uppercase text-white">Manage Order</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs text-[#888888] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            {feedback && (
              <div className="p-3 rounded bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200">
                {feedback}
              </div>
            )}

            <div className="p-3 rounded bg-[#080808] border border-white/10 text-xs text-[#B4B4B4] space-y-1">
              <p><strong className="text-white">Service:</strong> {selected.serviceName}</p>
              <p><strong className="text-white">Location:</strong> {selected.location}</p>
              <p><strong className="text-white">Budget:</strong> {selected.budget}</p>
              <p><strong className="text-white">Brief:</strong> {selected.description}</p>
              {selected.revisionNote && (
                <p className="text-[#FF9D42]">
                  <strong>Client Revision Note:</strong> {selected.revisionNote}
                </p>
              )}
            </div>

            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">Project Name</span>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#080808] border border-white/15 text-sm text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">Status</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 rounded bg-[#080808] border border-white/15 text-sm text-white"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  <option value="Rejected">Rejected</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">Deadline</span>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-[#080808] border border-white/15 text-sm text-white"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                Assigned Team Member
              </span>
              <input
                type="text"
                value={assignedTeamMember}
                onChange={(e) => setAssignedTeamMember(e.target.value)}
                placeholder="e.g., Rohan / Sabari / Camera Unit A"
                className="w-full px-3 py-2 rounded bg-[#080808] border border-white/15 text-sm text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#FF6A00]" />
                <span>Internal Admin Notes (Private — Hidden from Client)</span>
              </span>
              <textarea
                rows={3}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Gear checklist, call times, internal edit notes..."
                className="w-full px-3 py-2 rounded bg-[#080808] border border-white/15 text-sm text-white resize-none"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md cursor-pointer"
            >
              {saving ? 'SAVING CHANGES...' : 'UPDATE ORDER & NOTIFY CLIENT'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
