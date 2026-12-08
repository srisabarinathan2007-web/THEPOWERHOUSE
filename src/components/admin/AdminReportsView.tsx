import type { BookingOrder } from '../../types';

export function AdminReportsView({ bookings }: { bookings: BookingOrder[] }) {
  // Compute real database analytics
  const monthlyCounts = new Map<string, number>();
  const serviceCounts = new Map<string, number>();

  bookings.forEach((b) => {
    const monthKey = b.preferredDate ? b.preferredDate.slice(0, 7) : 'Unscheduled';
    monthlyCounts.set(monthKey, (monthlyCounts.get(monthKey) || 0) + 1);
    serviceCounts.set(b.serviceName, (serviceCounts.get(b.serviceName) || 0) + 1);
  });

  const monthlyEntries = Array.from(monthlyCounts.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  );
  const serviceEntries = Array.from(serviceCounts.entries()).sort((a, b) => b[1] - a[1]);
  const maxMonth = Math.max(...monthlyEntries.map((m) => m[1]), 1);
  const maxService = Math.max(...serviceEntries.map((s) => s[1]), 1);

  const completed = bookings.filter((b) => b.status === 'Completed').length;
  const pending = bookings.filter((b) =>
    ['Booking Received', 'Under Review', 'Confirmed', 'In Progress', 'Preview Ready', 'Revision Requested'].includes(
      b.status
    )
  ).length;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl uppercase text-white">Reports &amp; Analytics</h2>
        <p className="text-sm text-[#888888] mt-1">
          Live production telemetry computed directly from Firestore bookings and project statuses.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-xl uppercase text-white">Monthly Bookings</h3>
          {monthlyEntries.length === 0 ? (
            <p className="text-sm text-[#888888]">No booking records yet.</p>
          ) : (
            <div className="space-y-3">
              {monthlyEntries.map(([month, count]) => (
                <div key={month} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono-tabular text-[#D4D4D4]">{month}</span>
                    <span className="font-mono-tabular text-[#FF9D42]">{count}</span>
                  </div>
                  <div className="h-2.5 bg-[#080808] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FF6A00]"
                      style={{ width: `${Math.round((count / maxMonth) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-xl uppercase text-white">Service-Wise Bookings</h3>
          {serviceEntries.length === 0 ? (
            <p className="text-sm text-[#888888]">No service breakdown yet.</p>
          ) : (
            <div className="space-y-3">
              {serviceEntries.map(([srv, count]) => (
                <div key={srv} className="space-y-1">
                  <div className="flex justify-between text-xs gap-4">
                    <span className="text-[#D4D4D4] truncate">{srv}</span>
                    <span className="font-mono-tabular text-[#FF9D42] shrink-0">{count}</span>
                  </div>
                  <div className="h-2.5 bg-[#080808] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FF9D42]"
                      style={{ width: `${Math.round((count / maxService) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-1">
          <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">Completed Projects</p>
          <p className="font-mono-tabular text-4xl font-bold text-emerald-400">{completed}</p>
        </div>
        <div className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-1">
          <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">Pending / Active Projects</p>
          <p className="font-mono-tabular text-4xl font-bold text-[#FF6A00]">{pending}</p>
        </div>
      </div>
    </div>
  );
}
