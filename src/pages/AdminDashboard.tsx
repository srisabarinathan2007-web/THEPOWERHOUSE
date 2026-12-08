import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Inbox,
  Briefcase,
  FolderKanban,
  FileUp,
  Video,
  UserCog,
  Clapperboard,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  ShieldAlert,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  listAllClients,
  markNotificationRead,
  subscribeAllBookings,
  subscribeAllProjectFilesAdmin,
  subscribeNotifications,
} from '../firebase/firestore';
import type {
  BookingOrder,
  GuestBookingItem,
  NotificationItem,
  ProjectFileRecord,
  UserProfile,
} from '../types';
import { AdminBookingManager } from '../components/admin/AdminBookingManager';
import { AdminFileUploadManager } from '../components/admin/AdminFileUploadManager';
import { AdminPortfolioTeamManager } from '../components/admin/AdminPortfolioTeamManager';
import { AdminReportsView } from '../components/admin/AdminReportsView';

type AdminTab =
  | 'dashboard'
  | 'clients'
  | 'requests'
  | 'orders'
  | 'projects'
  | 'references'
  | 'uploads'
  | 'team'
  | 'portfolio'
  | 'notifications'
  | 'reports'
  | 'settings';

export default function AdminDashboard() {
  const {
    adminToken,
    adminUsername,
    setAdminSession,
    firebaseUser,
    isGoogleAdmin,
    loginClientWithGoogle,
  } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [selectedClient, setSelectedClient] = useState<UserProfile | null>(null);
  const [bookings, setBookings] = useState<BookingOrder[]>([]);
  const [guestBookings, setGuestBookings] = useState<GuestBookingItem[]>([]);
  const [files, setFiles] = useState<ProjectFileRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!adminToken) {
      navigate('/admin-login', { replace: true });
    }
  }, [adminToken, navigate]);

  const loadGuestBookings = () => {
    if (!adminToken) return;
    fetch('/api/bookings/guest', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((res) => (res.ok ? res.json() : { bookings: [] }))
      .then((data) => setGuestBookings(data.bookings || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadGuestBookings();
  }, [adminToken]);

  useEffect(() => {
    if (!adminToken || !isGoogleAdmin) return;
    listAllClients()
      .then(setClients)
      .catch((err) => console.warn('Clients read skipped:', err));
    const unsubBookings = subscribeAllBookings(setBookings);
    const unsubFiles = subscribeAllProjectFilesAdmin(setFiles);
    const unsubNotifs = subscribeNotifications('admin', 'admin', setNotifications);
    return () => {
      unsubBookings();
      unsubFiles();
      unsubNotifs();
    };
  }, [adminToken, isGoogleAdmin]);

  if (!adminToken) return null;

  const handleConnectGoogleAdmin = async () => {
    setGoogleAuthError(null);
    try {
      await loginClientWithGoogle();
    } catch (err) {
      setGoogleAuthError(err instanceof Error ? err.message : 'Google authentication failed.');
    }
  };

  const handleLogout = () => {
    setAdminSession(null, null);
    navigate('/', { replace: true });
  };

  const totalClients = clients.length;
  const totalOrders = bookings.length;
  const newBookingsCount =
    bookings.filter((b) => b.status === 'Booking Received').length + guestBookings.length;
  const pendingOrdersCount = bookings.filter((b) =>
    ['Booking Received', 'Under Review'].includes(b.status)
  ).length;
  const activeProjectsCount = bookings.filter((b) =>
    ['Confirmed', 'In Progress', 'Preview Ready', 'Revision Requested'].includes(b.status)
  ).length;
  const completedProjectsCount = bookings.filter((b) => b.status === 'Completed').length;
  const referenceUploadsCount = files.filter((f) => f.uploaderRole === 'client').length;
  const upcomingDeadlinesCount = bookings.filter(
    (b) => Boolean(b.deadline) && b.status !== 'Completed' && b.status !== 'Rejected'
  ).length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const sidebarLinks: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'clients', label: 'Client Management', icon: Users },
    { id: 'requests', label: 'Booking Requests', icon: Inbox, badge: newBookingsCount },
    { id: 'orders', label: 'All Orders', icon: Briefcase },
    { id: 'projects', label: 'Project Management', icon: FolderKanban },
    { id: 'references', label: 'Reference Uploads', icon: FileUp },
    { id: 'uploads', label: 'Video & File Uploads', icon: Video },
    { id: 'team', label: 'Team Management', icon: UserCog },
    { id: 'portfolio', label: 'Portfolio Management', icon: Clapperboard },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#080808] text-white flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0D0D0E] border-b lg:border-b-0 lg:border-r border-white/10 p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-lg font-bold tracking-[0.12em] uppercase text-white hover:text-[#FF6A00] transition-colors cursor-pointer"
            >
              THE POWER HOUSE
            </button>
            <p className="text-xs text-[#FF9D42] mt-1">Admin · {adminUsername}</p>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {sidebarLinks.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FF6A00] text-white'
                      : 'text-[#B4B4B4] hover:bg-[#17171A] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 rounded bg-black/30">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 lg:mt-6 flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#A8A8A8] hover:text-red-400 hover:bg-[#17171A] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl space-y-8">
        {/* Zero-Trust Firestore Admin Verification Banner */}
        {!isGoogleAdmin && (
          <div className="p-5 rounded-xl bg-[#19120B] border border-[#FF6A00]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#FF6A00] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  Verify Authorized Google Admin Account for Cloud Firestore Sync
                </p>
                <p className="text-xs text-[#C4C4C4]">
                  {firebaseUser
                    ? `Signed in as ${firebaseUser.email}, which is not listed as an Admin in Firestore rules.`
                    : 'Firestore rules enforce strict admin identity verification. Connect your authorized Google Admin account to manage live orders, clients, and uploads.'}
                </p>
                {googleAuthError && <p className="text-xs text-red-400">{googleAuthError}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={handleConnectGoogleAdmin}
              className="px-4 py-2.5 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md shrink-0 cursor-pointer"
            >
              Verify Google Admin
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#FF6A00]">
                Studio Command Center
              </p>
              <h1 className="font-display text-3xl sm:text-4xl uppercase text-white mt-1">
                Admin Dashboard
              </h1>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Clients', value: totalClients },
                { label: 'Total Orders', value: totalOrders },
                { label: 'New Bookings', value: newBookingsCount },
                { label: 'Pending Orders', value: pendingOrdersCount },
                { label: 'Active Projects', value: activeProjectsCount },
                { label: 'Completed Projects', value: completedProjectsCount },
                { label: 'Reference Uploads', value: referenceUploadsCount },
                { label: 'Upcoming Deadlines', value: upcomingDeadlinesCount },
              ].map((card) => (
                <div
                  key={card.label}
                  className="p-5 rounded-xl bg-[#111111] border border-white/10 space-y-1.5"
                >
                  <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">{card.label}</p>
                  <p className="font-mono-tabular text-3xl font-bold text-white">{card.value}</p>
                </div>
              ))}
            </div>

            <AdminReportsView bookings={bookings} />
          </div>
        )}

        {activeTab === 'clients' && (
          <div className="space-y-6">
            <h2 className="font-display text-3xl uppercase text-white">Client Management</h2>
            {selectedClient ? (
              <div className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-2xl uppercase text-white">
                      {selectedClient.displayName}
                    </h3>
                    <p className="text-xs text-[#A8A8A8]">
                      {selectedClient.email} · {selectedClient.phone || 'No phone provided'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedClient(null)}
                    className="text-xs uppercase text-[#FF6A00] cursor-pointer"
                  >
                    Back to Clients
                  </button>
                </div>
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">
                    Client Order History
                  </p>
                  {bookings
                    .filter((b) => b.clientUid === selectedClient.uid)
                    .map((o) => (
                      <div
                        key={o.id}
                        className="p-3.5 rounded-lg bg-[#080808] border border-white/10 flex justify-between text-sm"
                      >
                        <span>
                          <span className="font-mono-tabular text-[#FF6A00]">{o.bookingCode}</span>{' '}
                          — {o.projectTitle}
                        </span>
                        <span className="text-[#FF9D42]">{o.status}</span>
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#111111] border border-white/10 rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0B0B0C] border-b border-white/10 text-xs uppercase tracking-[0.12em] text-[#888888]">
                    <tr>
                      <th className="py-3.5 px-4">Client Name</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4">Phone</th>
                      <th className="py-3.5 px-4 text-right">Orders</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {clients.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 px-4 text-center text-[#888888]">
                          No registered clients found.
                        </td>
                      </tr>
                    ) : (
                      clients.map((c) => {
                        const orderCount = bookings.filter((b) => b.clientUid === c.uid).length;
                        return (
                          <tr
                            key={c.uid}
                            onClick={() => setSelectedClient(c)}
                            className="hover:bg-white/[0.03] cursor-pointer"
                          >
                            <td className="py-3 px-4 font-medium text-white">{c.displayName}</td>
                            <td className="py-3 px-4 text-[#B4B4B4]">{c.email}</td>
                            <td className="py-3 px-4 font-mono-tabular text-[#888888]">
                              {c.phone || '—'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-tabular text-[#FF9D42]">
                              {orderCount}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'requests' && (
          <AdminBookingManager
            mode="requests"
            bookings={bookings}
            guestBookings={guestBookings}
            adminUsername={adminUsername || 'Admin'}
            adminToken={adminToken}
            onRefreshGuest={loadGuestBookings}
          />
        )}

        {activeTab === 'orders' && (
          <AdminBookingManager
            mode="orders"
            bookings={bookings}
            guestBookings={guestBookings}
            adminUsername={adminUsername || 'Admin'}
            adminToken={adminToken}
            onRefreshGuest={loadGuestBookings}
          />
        )}

        {activeTab === 'projects' && (
          <AdminBookingManager
            mode="projects"
            bookings={bookings}
            guestBookings={guestBookings}
            adminUsername={adminUsername || 'Admin'}
            adminToken={adminToken}
            onRefreshGuest={loadGuestBookings}
          />
        )}

        {activeTab === 'references' && (
          <AdminFileUploadManager
            mode="references"
            clients={clients}
            bookings={bookings}
            files={files}
            adminToken={adminToken}
          />
        )}

        {activeTab === 'uploads' && (
          <AdminFileUploadManager
            mode="uploads"
            clients={clients}
            bookings={bookings}
            files={files}
            adminToken={adminToken}
          />
        )}

        {activeTab === 'team' && <AdminPortfolioTeamManager mode="team" />}

        {activeTab === 'portfolio' && <AdminPortfolioTeamManager mode="portfolio" />}

        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <h2 className="font-display text-3xl uppercase text-white">Admin Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#888888]">No notifications yet.</p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                      n.read ? 'bg-[#111111] border-white/10' : 'bg-[#18120E] border-[#FF6A00]/60'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{n.title}</p>
                      <p className="text-xs text-[#B4B4B4] mt-1">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="px-3 py-1.5 rounded bg-[#FF6A00] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark Read</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'reports' && <AdminReportsView bookings={bookings} />}

        {activeTab === 'settings' && (
          <div className="max-w-2xl bg-[#111111] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-3xl uppercase text-white">Studio Settings</h2>
            <div className="space-y-2 text-sm text-[#B4B4B4]">
              <p>
                <strong className="text-white">Admin Username:</strong> {adminUsername}
              </p>
              <p>
                <strong className="text-white">Google Admin Sync:</strong>{' '}
                {isGoogleAdmin ? `Verified (${firebaseUser?.email})` : 'Not linked'}
              </p>
              <p className="text-xs text-[#888888] pt-2">
                To set permanent production credentials, configure <code>ADMIN_USERNAME</code>,{' '}
                <code>ADMIN_PASSCODE</code>, and <code>ADMIN_SESSION_SECRET</code> in your
                environment secrets panel.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
