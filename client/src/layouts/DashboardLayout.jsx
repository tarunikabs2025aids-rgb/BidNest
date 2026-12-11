import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  Package,
  MessageSquare,
  Bell,
  User,
  Search,
  Gavel,
  Bookmark,
  ShieldCheck,
  Users,
  Tags,
  AlertOctagon,
  Sliders,
  Briefcase,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuthStore } from '../store/useAuthStore';

export default function DashboardLayout() {
  const { user } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navByRole = {
    customer: [
      { to: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/customer/post', label: 'Post Requirement', icon: PlusCircle },
      { to: '/customer/requirements', label: 'My Requirements', icon: FileText },
      { to: '/orders', label: 'Orders & Escrow', icon: Package },
      { to: '/messages', label: 'Messages', icon: MessageSquare },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/profile', label: 'Profile', icon: User },
    ],
    provider: [
      { to: '/provider/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/browse', label: 'Browse Auctions', icon: Search },
      { to: '/provider/bids', label: 'My Bids', icon: Gavel },
      { to: '/provider/watchlist', label: 'Watchlist', icon: Bookmark },
      { to: '/orders', label: 'Won Jobs & Orders', icon: Package },
      { to: '/provider/profile', label: 'Business Profile', icon: Briefcase },
      { to: '/messages', label: 'Messages', icon: MessageSquare },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
    admin: [
      { to: '/admin', label: 'Platform Analytics', icon: LayoutDashboard, end: true },
      { to: '/admin/verifications', label: 'Provider Verifications', icon: ShieldCheck },
      { to: '/admin/users', label: 'Users Management', icon: Users },
      { to: '/admin/auctions', label: 'Auctions Moderation', icon: Gavel },
      { to: '/admin/categories', label: 'Categories', icon: Tags },
      { to: '/admin/disputes', label: 'Disputes & Reports', icon: AlertOctagon },
      { to: '/admin/settings', label: 'Settings & Audit Log', icon: Sliders },
    ],
  };

  const links = navByRole[user?.role] || navByRole.customer;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex gap-6">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 p-4 shadow-2xl' : 'hidden'
          } lg:block lg:static lg:w-60 shrink-0 no-print`}
        >
          <div className="card-surface p-3 sticky top-24 space-y-1">
            <div className="px-3 py-2 mb-2 border-b border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {user?.role} Workspace
              </p>
            </div>
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </aside>

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
