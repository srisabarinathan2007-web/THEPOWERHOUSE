import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Briefcase,
  Upload,
  FolderOpen,
  Bell,
  LogOut,
  Check,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getFirebaseIdToken } from '../firebase/auth';
import {
  createAuthenticatedBooking,
  markNotificationRead,
  subscribeClientBookings,
  subscribeClientProjectFiles,
  subscribeNotifications,
} from '../firebase/firestore';
import type {
  BookingOrder,
  GuestBookingItem,
  NotificationItem,
  ProjectFileRecord,
} from '../types';
import { ClientOrdersView } from '../components/client/ClientOrdersView';
import { ClientReferenceUpload } from '../components/client/ClientReferenceUpload';
import { ClientProjectFiles } from '../components/client/ClientProjectFiles';
import { ClientProfileView } from '../components/client/ClientProfileView';

type ClientTab =
  | 'dashboard'
  | 'profile'
  | 'orders'
  | 'upload'
  | 'files'
  | 'notifications';

export default function ClientDashboard() {
  const { authReady, firebaseUser, clientProfile, logoutClient, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<ClientTab>('dashboard');
  const [orders, setOrders] = useState<BookingOrder[]>([]);
  const [files, setFiles] = useState<ProjectFileRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (authReady && !firebaseUser) {
      navigate('/client-login', { replace: true });
    }
  }, [authReady, firebaseUser, navigate]);

  // Claim any guest bookings submitted with this client's verified Google email
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    (async () => {
      try {
        const token = await getFirebaseIdToken();
        if (!token) return;
        const res = await fetch('/api/bookings/claim', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as { bookings?: GuestBookingItem[] };
        if (data.bookings && data.bookings.length > 0) {
          for (const g of data.bookings) {
            await createAuthenticatedBooking({
              clientUid: firebaseUser.uid,
              clientName: g.clientName,
              clientEmail: firebaseUser.email || g.clientEmail,
              whatsapp: g.whatsapp,
              serviceName: g.serviceName,
              projectTitle: g.projectTitle,
              preferredDate: g.preferredDate,
              location: g.location,
              budget: g.budget,
              description: g.description,
              bookingCode: g.bookingCode,
            });
          }
        }
      } catch (err) {
        console.warn('Booking claim check skipped:', err);
      }
    })();
  }, [authReady, firebaseUser]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const unsubOrders = subscribeClientBookings(firebaseUser.uid, setOrders);
    const unsubFiles = subscribeClientProjectFiles(firebaseUser.uid, setFiles);
    const unsubNotifs = subscribeNotifications('client', firebaseUser.uid, setNotifications);
    return () => {
      unsubOrders();
      unsubFiles();
      unsubNotifs();
    };
  }, [authReady, firebaseUser]);

  if (!authReady || !firebaseUser) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-[#FF6A00]" />
        <span className="text-sm text-[#888888]">Loading Client Portal...</span>
      </div>
    );
  }

  const totalOrders = orders.length;
  const activeProjects = orders.filter((o) =>
    ['Confirmed', 'In Progress', 'Preview Ready', 'Revision Requested'].includes(o.status)
  ).length;
  const completedProjects = orders.filter((o) => o.status === 'Completed').length;
  const pendingBookings = orders.filter((o) =>
    ['Booking Received', 'Under Review'].includes(o.status)
  ).length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const sidebarItems: { id: ClientTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'orders', label: 'My Orders', icon: Briefcase },
    { id: 'upload', label: 'Upload References', icon: Upload },
    { id: 'files', label: 'Project Files', icon: FolderOpen },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
  ];

  const handleLogout = async () => {
    await logoutClient();
    navigate('/', { replace: true });
  };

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
            <p className="text-xs text-[#888888] mt-1 truncate">
              Client Portal · {clientProfile?.displayName || firebaseUser.email}
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          className="mt-4 lg:mt-8 flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-[#A8A8A8] hover:text-red-400 hover:bg-[#17171A] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#FF6A00]">
                  Client Overview
                </p>
                <h1 className="font-display text-3xl sm:text-4xl uppercase text-white mt-1">
                  Welcome, {clientProfile?.displayName || 'Client'}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => navigate('/#booking')}
                className="px-5 py-2.5 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.12em] rounded-md cursor-pointer"
              >
                New Booking
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Orders', value: totalOrders },
                { label: 'Active Projects', value: activeProjects },
                { label: 'Completed Projects', value: completedProjects },
                { label: 'Pending Bookings', value: pendingBookings },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-5 rounded-xl bg-[#111111] border border-white/10 space-y-2"
                >
                  <p className="text-xs uppercase tracking-[0.14em] text-[#888888]">{kpi.label}</p>
                  <p className="font-mono-tabular text-3xl font-bold text-white">{kpi.value}</p>
                </div>
              ))}
            </div>

            <ClientOrdersView orders={orders.slice(0, 5)} />
          </div>
        )}

        {activeTab === 'profile' && (
          <ClientProfileView profile={clientProfile} onUpdated={refreshProfile} />
        )}

        {activeTab === 'orders' && <ClientOrdersView orders={orders} />}

        {activeTab === 'upload' && (
          <ClientReferenceUpload
            clientUid={firebaseUser.uid}
            orders={orders}
            referenceFiles={files}
          />
        )}

        {activeTab === 'files' && <ClientProjectFiles orders={orders} files={files} />}

        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <h2 className="font-display text-3xl uppercase text-white">Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#888888]">No notifications yet.</p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                      n.read
                        ? 'bg-[#111111] border-white/10'
                        : 'bg-[#18120E] border-[#FF6A00]/60'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white">{n.title}</p>
                      <p className="text-xs text-[#B4B4B4]">{n.message}</p>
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
      </main>
    </div>
  );
}
