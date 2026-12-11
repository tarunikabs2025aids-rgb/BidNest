import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  Sun,
  Moon,
  Languages,
  LogOut,
  LayoutDashboard,
  MessageSquare,
  Package,
  User as UserIcon,
  PlusCircle,
  Menu,
  X,
} from 'lucide-react';
import Logo from './Logo';
import Avatar from './Avatar';
import { useAuthStore } from '../store/useAuthStore';
import { useAppStore } from '../store/useAppStore';
import api from '../services/api';
import { disconnectSocket } from '../services/socket';
import { formatDistanceToNow } from 'date-fns';

export default function Navbar({ onToggleSidebar }) {
  const navigate = useNavigate();
  const { user, clearAuth } = useAuthStore();
  const { theme, toggleTheme, lang, toggleLang, t, unreadNotifications, setUnreadNotifications } =
    useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState([]);

  const notifRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const res = await api.get('/notifications?limit=6');
      setRecentNotifs(res.data.data || []);
      if (res.data.meta?.unreadCount !== undefined) {
        setUnreadNotifications(res.data.meta.unreadCount);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) loadNotifications();
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/browse${searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : ''}`);
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    disconnectSocket();
    clearAuth();
    setUserMenuOpen(false);
    navigate('/');
  };

  const handleMarkRead = async (n) => {
    if (!n.isRead) {
      try {
        await api.patch(`/notifications/${n._id}/read`);
        setUnreadNotifications(Math.max(0, unreadNotifications - 1));
        setRecentNotifs((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      } catch {
        // ignore
      }
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'provider'
      ? '/provider/dashboard'
      : '/customer/dashboard';

  return (
    <header className="sticky top-0 z-40 glass border-b border-slate-200/80 dark:border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <Link to="/">
            <Logo />
          </Link>
        </div>

        {/* Desktop Search */}
        <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-sm xl:max-w-md mx-2 min-w-[220px]">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
            />
          </div>
        </form>

        {/* Nav Actions */}
        <nav className="hidden lg:flex items-center gap-1.5 shrink-0">
          <Link
            to="/browse"
            className="whitespace-nowrap px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 rounded-xl hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
          >
            {t('browseAuctions')}
          </Link>
          <Link
            to="/providers"
            className="whitespace-nowrap px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 rounded-xl hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
          >
            {t('providers')}
          </Link>

          {(!user || user.role === 'customer') && (
            <Link
              to={user ? '/customer/post' : '/register?role=customer'}
              className="whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-xl bg-bid-500 hover:bg-bid-600 text-slate-950 shadow-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              {t('postRequirement')}
            </Link>
          )}

          {/* Language Toggle */}
          <button
            type="button"
            onClick={toggleLang}
            title="Toggle English / Tamil"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Languages className="w-4 h-4" />
            {lang === 'en' ? 'EN' : 'தமிழ்'}
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <>
              {/* Notifications Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    loadNotifications();
                  }}
                  aria-label="Notifications"
                  className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 card-surface shadow-xl p-2 z-50">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-display font-bold text-sm">{t('notifications')}</span>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {recentNotifs.length === 0 ? (
                        <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                      ) : (
                        recentNotifs.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => handleMarkRead(n)}
                            className={`w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                              !n.isRead ? 'bg-brand-50/40 dark:bg-brand-950/30' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                              {n.message}
                            </p>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div className="relative" ref={userRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Avatar src={user.avatar} name={user.name} size="sm" />
                  <div className="text-left hidden lg:block">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                      {user.name}
                    </p>
                    <p className="text-[10px] capitalize text-brand-600 dark:text-brand-400 font-medium">
                      {user.role}
                    </p>
                  </div>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 card-surface shadow-xl p-1.5 z-50">
                    <Link
                      to={dashboardPath}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <LayoutDashboard className="w-4 h-4 text-brand-600" />
                      {t('dashboard')}
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Package className="w-4 h-4 text-emerald-600" />
                      {t('orders')}
                    </Link>
                    <Link
                      to="/messages"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <MessageSquare className="w-4 h-4 text-sky-600" />
                      {t('messages')}
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <UserIcon className="w-4 h-4 text-slate-500" />
                      Profile Settings
                    </Link>
                    <hr className="my-1 border-slate-100 dark:border-slate-800" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('logout')}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 ml-1">
              <Link
                to="/login"
                className="px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                {t('login')}
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-sm"
              >
                {t('register')}
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile menu button */}
        <div className="flex lg:hidden items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
          <form onSubmit={handleSearch} className="mb-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800"
            />
          </form>
          <Link to="/browse" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium">
            {t('browseAuctions')}
          </Link>
          <Link to="/providers" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium">
            {t('providers')}
          </Link>
          {user ? (
            <>
              <Link to={dashboardPath} onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium">
                {t('dashboard')}
              </Link>
              <Link to="/orders" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium">
                {t('orders')}
              </Link>
              <Link to="/messages" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium">
                {t('messages')}
              </Link>
              <Link to="/notifications" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium">
                {t('notifications')} ({unreadNotifications})
              </Link>
              <button onClick={handleLogout} className="block py-2 text-sm font-medium text-red-600">
                {t('logout')}
              </button>
            </>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">
                {t('login')}
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                {t('register')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
